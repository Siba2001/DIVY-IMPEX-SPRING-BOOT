import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { apiService } from '../services/apiService';
import { queryClient } from '../lib/queryClient';

const AuthContext = createContext();

// =========================================================================
// SHARED WORKSTATION TIMEOUT LIMITS (Manufacturing Security Standards)
// =========================================================================
// 1. Inactivity Timeout: 60 minutes of zero mouse/keyboard interactions
const INACTIVITY_TIMEOUT_MS = 60 * 60 * 1000;
// 2. Absolute Session Limit: 12 hours (covers standard factory shift)
const MAX_SHIFT_DURATION_MS = 12 * 60 * 60 * 1000;

export const AuthProvider = ({ children }) => {
  const [users, setUsers] = useState([]);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [sessionNotice, setSessionNotice] = useState('');
  const lastActivityRef = useRef(Date.now());
  const loginTimeRef = useRef(Date.now());

  const clearClientCaches = useCallback(() => {
    setUser(null);
    setUsers([]);
    queryClient.clear();
  }, []);

  // Perform secure automatic logout with notice
  const performAutoLogout = useCallback((reasonMessage) => {
    clearClientCaches();
    apiService.logoutSession();
    if (reasonMessage) {
      setSessionNotice(reasonMessage);
    }
  }, [clearClientCaches]);

  // Standard user-initiated logout
  const logout = useCallback(() => {
    clearClientCaches();
    setSessionNotice('');
    apiService.logoutSession();
  }, [clearClientCaches]);

  // Restore session from HttpOnly cookie on initial app load
  useEffect(() => {
    let active = true;
    const bootstrapSession = async () => {
      try {
        await apiService.ensureCsrf();
        const sessionUser = await apiService.getCurrentSession();
        if (!active) return;
        if (sessionUser) {
          const now = Date.now();
          loginTimeRef.current = now;
          lastActivityRef.current = now;
          setUser({ ...sessionUser, loginTime: now });
        } else {
          setUser(null);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setAuthLoading(false);
      }
    };
    bootstrapSession();
    return () => {
      active = false;
    };
  }, []);

  // Fetch registered users directory from database (admin-only endpoint)
  const refreshUsers = useCallback(async () => {
    try {
      const remoteUsers = await apiService.getUsers();
      if (Array.isArray(remoteUsers)) {
        setUsers(remoteUsers);
      }
    } catch (e) {
      console.warn('[DIVY Auth] Could not fetch remote users:', e);
    }
  }, []);

  useEffect(() => {
    if (user && String(user.role || '').toLowerCase() === 'admin') {
      refreshUsers();
    }
  }, [user, refreshUsers]);

  // Listen for server-side token expiry / rejection events
  useEffect(() => {
    const handleAuthExpired = () => {
      performAutoLogout('Your server session expired or was revoked. Please sign in again.');
    };
    window.addEventListener('divy_auth_expired', handleAuthExpired);
    return () => window.removeEventListener('divy_auth_expired', handleAuthExpired);
  }, [performAutoLogout]);

  // =========================================================================
  // SHARED COMPUTER INACTIVITY TRACKER & EXPIRY TIMER (In-Memory)
  // =========================================================================
  useEffect(() => {
    if (!user) return;

    const recordUserActivity = () => {
      const now = Date.now();
      if (now - lastActivityRef.current > 10000) {
        lastActivityRef.current = now;
      }
    };

    const activityEvents = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    activityEvents.forEach((evt) => {
      window.addEventListener(evt, recordUserActivity, { passive: true });
    });

    const intervalTimer = setInterval(() => {
      const now = Date.now();
      if (now - lastActivityRef.current > INACTIVITY_TIMEOUT_MS) {
        performAutoLogout('Your session expired due to 60 minutes of inactivity. Please sign in again.');
        return;
      }
      if (now - loginTimeRef.current > MAX_SHIFT_DURATION_MS) {
        performAutoLogout('Your 12-hour factory shift session limit has ended. Please sign in again.');
      }
    }, 30000);

    return () => {
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, recordUserActivity);
      });
      clearInterval(intervalTimer);
    };
  }, [user, performAutoLogout]);

  // Authenticate user via HttpOnly Cookie + CSRF
  const login = async (username, password) => {
    const cleanUser = String(username || '').trim().toLowerCase();
    const cleanPass = String(password || '').trim();

    if (!cleanUser || !cleanPass) {
      return { success: false, message: 'Please enter both User ID and Password!' };
    }

    try {
      const result = await apiService.loginUser(cleanUser, cleanPass);
      if (result && result.success && result.user) {
        const now = Date.now();
        loginTimeRef.current = now;
        lastActivityRef.current = now;
        const sessionPayload = {
          ...result.user,
          loginTime: now
        };
        setUser(sessionPayload);
        setSessionNotice('');
        return { success: true, user: sessionPayload };
      }
      return { success: false, message: result?.message || 'Invalid username or password!' };
    } catch (err) {
      return { success: false, message: err.message || 'Authentication failed. Please verify credentials or network connection.' };
    }
  };

  // Create new User ID & Password in Database
  const createUser = async ({ username, password, name, role = 'worker', email = '', workerId = '' }) => {
    const cleanUser = String(username || '').trim();
    const cleanPass = String(password || '').trim();
    const cleanName = String(name || '').trim();

    if (!cleanUser) {
      return { success: false, message: 'User ID (Username) is required!' };
    }
    if (!cleanPass || cleanPass.length < 4) {
      return { success: false, message: 'Password must be at least 4 characters long!' };
    }
    if (!cleanName) {
      return { success: false, message: 'Full Name is required!' };
    }

    try {
      const result = await apiService.createUser({
        username: cleanUser,
        password: cleanPass,
        name: cleanName,
        role: role.toLowerCase(),
        email: email.trim(),
        workerId: workerId.trim() || undefined
      });

      if (result && result.success) {
        await refreshUsers();
        return { success: true, message: result.message || `User account "${cleanUser}" created successfully!` };
      }
      return { success: false, message: result?.message || 'Failed to create user in database.' };
    } catch (err) {
      return { success: false, message: err.message || 'Error connecting to database to create user.' };
    }
  };

  // Change Password for any user (stored in Database with BCrypt)
  const changeUserPassword = async (username, newPassword) => {
    const cleanUser = String(username || '').trim().toLowerCase();
    const cleanPass = String(newPassword || '').trim();

    if (!cleanPass || cleanPass.length < 4) {
      return { success: false, message: 'New password must be at least 4 characters long!' };
    }

    try {
      const result = await apiService.changeUserPassword(cleanUser, cleanPass);
      if (result && result.success) {
        const targetUserObj = users.find((u) => String(u.username || '').trim().toLowerCase() === cleanUser);
        const targetRole = String(result.role || targetUserObj?.role || '').trim().toLowerCase();
        const isCurrentUser = !!(user && String(user.username || '').trim().toLowerCase() === cleanUser);
        const isAdminAccount = targetRole === 'admin';

        if (isCurrentUser || isAdminAccount) {
          performAutoLogout('Password updated successfully. Your session and credentials have been cleared—please sign in again.');
          return {
            success: true,
            loggedOut: true,
            message: result.message || `Password for "${cleanUser}" updated successfully!`
          };
        }

        return { success: true, loggedOut: false, message: result.message || `Password for "${cleanUser}" updated successfully!` };
      }
      return { success: false, message: result?.message || 'Failed to update password in database.' };
    } catch (err) {
      return { success: false, message: err.message || 'Error communicating with database.' };
    }
  };

  // Change User ID (Username) in Database
  const changeUserId = async (oldUsername, newUsername) => {
    const cleanOld = String(oldUsername || '').trim();
    const cleanNew = String(newUsername || '').trim();

    if (!cleanNew) {
      return { success: false, message: 'New User ID cannot be empty!' };
    }

    try {
      const result = await apiService.changeUserId(cleanOld, cleanNew);
      if (result && result.success) {
        await refreshUsers();
        if (user && user.username.toLowerCase() === cleanOld.toLowerCase()) {
          setUser({ ...user, username: cleanNew });
        }
        return { success: true, message: result.message || `User ID changed to "${cleanNew}"!` };
      }
      return { success: false, message: result?.message || 'Failed to change User ID.' };
    } catch (err) {
      return { success: false, message: err.message || 'Error connecting to database.' };
    }
  };

  // Delete User from Database
  const deleteUser = async (username) => {
    const cleanUser = String(username || '').trim();
    try {
      const result = await apiService.deleteUser(cleanUser);
      if (result && result.success) {
        await refreshUsers();
        if (user && user.username.toLowerCase() === cleanUser.toLowerCase()) {
          logout();
        }
        return { success: true, message: result.message || `User "${cleanUser}" deleted.` };
      }
      return { success: false, message: result?.message || 'Failed to delete user.' };
    } catch (err) {
      return { success: false, message: err.message || 'Error connecting to database.' };
    }
  };

  // Verify Master Key or Admin Password through backend API (ZERO SECRETS IN FRONTEND CODE)
  const verifyAdminMasterKey = async (inputKey) => {
    const cleanKey = String(inputKey || '').trim();
    if (!cleanKey) return false;

    try {
      const ok = await apiService.verifyAdminAccess(cleanKey);
      if (ok) {
        refreshUsers();
      }
      return ok;
    } catch (err) {
      console.warn('[DIVY Auth] Admin access verification error:', err);
      return false;
    }
  };

  const clearSessionNotice = useCallback(() => setSessionNotice(''), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        users,
        authLoading,
        sessionNotice,
        clearSessionNotice,
        refreshUsers,
        login,
        logout,
        createUser,
        changeUserPassword,
        changeUserId,
        deleteUser,
        verifyAdminMasterKey,
        isAuthenticated: !!user
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
