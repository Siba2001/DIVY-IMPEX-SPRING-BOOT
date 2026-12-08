// API Abstraction Service Layer for DIVY IMPEX
// Connected to Java Spring Boot + MySQL REST API with Local Cache & SWR Support

import { INITIAL_COMPANIES, INITIAL_WORKERS, INITIAL_DIAMONDS, INITIAL_HISTORIES } from '../data/mockData';

// Clear legacy mock data keys from earlier sessions
try {
  ['divy_companies_v1', 'divy_workers_v1', 'divy_diamonds_v1', 'divy_histories_v1'].forEach((k) => {
    localStorage.removeItem(k);
  });
} catch (e) { }

export const STORAGE_KEYS = {
  COMPANIES: 'divy_companies_clean',
  WORKERS: 'divy_workers_clean',
  DIAMONDS: 'divy_diamonds_clean',
  STATUSES: 'divy_statuses_clean',
  HISTORIES: 'divy_histories_clean',
  DISPATCHES: 'divy_dispatches_clean',
  SYNC_MODE: 'divy_sync_mode',
};

const RAW_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api').trim();
const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, '');

export const TOKEN_STORAGE_KEY = 'divy_auth_token';
export const PORTAL_TOKEN_KEY = 'divy_admin_portal_token';

const ADMIN_PORTAL_ACTIONS = new Set([
  'getUsers',
  'createUser',
  'changeUserPassword',
  'changeUserId',
  'deleteUser',
]);

const UNAUTHENTICATED_PATHS = new Set([
  '/auth/login',
  '/auth/verify-admin-access',
  '/health',
]);

export const getSessionToken = (action = '') => {
  try {
    if (ADMIN_PORTAL_ACTIONS.has(action)) {
      return sessionStorage.getItem(PORTAL_TOKEN_KEY) || localStorage.getItem(TOKEN_STORAGE_KEY) || '';
    }
    return localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(PORTAL_TOKEN_KEY) || '';
  } catch {
    return '';
  }
};

export const clearAuthTokens = () => {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(PORTAL_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
};

const currentSyncMode = 'cloud';

const isRemoteApiEnabled = () => {
  return Boolean(API_BASE_URL && API_BASE_URL.startsWith('http'));
};

// In-flight mutation cache to absorb rapid multiple clicks/submissions
const activeMutations = new Map();

// Helper: Call Spring Boot REST API Endpoint
const callApi = async (path, options = {}, actionName = '') => {
  if (!isRemoteApiEnabled()) {
    throw new Error('Backend API URL is not configured (VITE_API_BASE_URL).');
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const isUnauth = UNAUTHENTICATED_PATHS.has(normalizedPath);
  const sessionToken = isUnauth ? '' : getSessionToken(actionName);
  const method = (options.method || 'GET').toUpperCase();

  const handleBackendFailure = (errorMessage, status = 0) => {
    const msg = errorMessage || 'Backend API request failed';
    if (!isUnauth && (status === 401 || /^Unauthorized\b/i.test(msg))) {
      clearAuthTokens();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('divy_auth_expired', { detail: msg }));
      }
    }
    throw new Error(msg);
  };

  const executeRequest = async () => {
    const headers = {
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}),
      ...(options.headers || {}),
    };

    const res = await fetch(`${API_BASE_URL}${normalizedPath}`, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

    const text = await res.text();
    let json = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        if (!res.ok) {
          handleBackendFailure(`HTTP ${res.status}: ${res.statusText || text.slice(0, 100)}`, res.status);
        }
        throw new Error(`Invalid response format from backend: ${text.slice(0, 100)}`);
      }
    }

    if (!res.ok) {
      const errMsg = (json && (json.error || json.message)) || `HTTP ${res.status}: ${res.statusText || 'Request failed'}`;
      handleBackendFailure(errMsg, res.status);
    }

    if (json && typeof json === 'object' && 'success' in json) {
      if (!json.success) {
        handleBackendFailure(json.error || json.message, res.status);
      }
      return json.data;
    }

    return json;
  };

  if (method === 'GET') {
    return await executeRequest();
  }

  const mutationKey = `${method}:${normalizedPath}:${JSON.stringify(options.body || {})}`;
  if (activeMutations.has(mutationKey)) {
    return activeMutations.get(mutationKey);
  }

  const reqPromise = executeRequest();
  activeMutations.set(mutationKey, reqPromise);
  reqPromise.finally(() => {
    setTimeout(() => {
      activeMutations.delete(mutationKey);
    }, 1500);
  });

  return reqPromise;
};

// Helper: Initialize LocalStorage if empty
const initializeStorage = () => {
  if (!localStorage.getItem(STORAGE_KEYS.COMPANIES)) {
    localStorage.setItem(STORAGE_KEYS.COMPANIES, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.WORKERS)) {
    localStorage.setItem(STORAGE_KEYS.WORKERS, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.DIAMONDS)) {
    localStorage.setItem(STORAGE_KEYS.DIAMONDS, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.HISTORIES)) {
    localStorage.setItem(STORAGE_KEYS.HISTORIES, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.DISPATCHES)) {
    localStorage.setItem(STORAGE_KEYS.DISPATCHES, JSON.stringify([]));
  }
};

initializeStorage();

const getItem = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch (e) {
    return [];
  }
};

const setItem = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) { }
};

const MONTHS_MAP = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
};

// Local-timezone-safe yyyy-MM-dd normalizer (avoids UTC .toISOString() day-shifts)
export const normalizeLocalDate = (raw) => {
  if (raw === null || raw === undefined) return '';
  const s = String(raw).trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const isoPrefix = s.match(/^(\d{4}-\d{2}-\d{2})T/);
  if (isoPrefix) {
    const dt = new Date(s);
    if (!Number.isNaN(dt.getTime())) {
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    return isoPrefix[1];
  }
  const dmyText = s.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
  if (dmyText) {
    const m = MONTHS_MAP[dmyText[2].toLowerCase()];
    if (m) return `${dmyText[3]}-${m}-${dmyText[1].padStart(2, '0')}`;
  }
  const dt = new Date(s);
  if (!Number.isNaN(dt.getTime())) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return s;
};

// Helper: Sanitize & normalize diamond records so roughCutNo and shape are always consistent
export const normalizeDiamond = (d) => {
  if (!d) return d;
  const rawRough = d.roughCutNo ?? d.RoughCutNo ?? d['Rough Cut No'] ?? d['Rough.No / Cut.No'] ?? d['Rough No'] ?? d.rough_cut_no ?? d.roughNo ?? d.cutNo ?? '';
  const cleanRough = String(rawRough).trim();

  const rawSerial = d.serialNo ?? d.SerialNo ?? d['Serial No'] ?? d['Sr. No'] ?? d['Sr No'] ?? d['Lot No'] ?? '';
  const cleanSerial = String(rawSerial).trim();

  const rawBatchWeight = d.batchTotalWeight ?? d.BatchTotalWeight ?? d['Batch Total Weight'] ?? null;

  let shapeVal = (d.shape || d.size || '').trim();
  const lowerShape = shapeVal.toLowerCase();
  if (!shapeVal || lowerShape === 'emerald' || lowerShape.includes('ct') || /^\d+(\.\d+)?$/.test(shapeVal)) {
    shapeVal = 'Emeral';
  }

  let rawBarcode = d.barcode ?? d.Barcode ?? '';
  if (typeof rawBarcode === 'string' && rawBarcode.startsWith("'")) {
    rawBarcode = rawBarcode.substring(1);
  }
  const cleanBarcode = String(rawBarcode ?? '').trim().toUpperCase();

  let formattedRough = cleanRough;
  if (typeof formattedRough === 'string' && formattedRough.startsWith("'")) {
    formattedRough = formattedRough.substring(1);
  }

  let formattedSerial = cleanSerial;
  if (typeof formattedSerial === 'string' && formattedSerial.startsWith("'")) {
    formattedSerial = formattedSerial.substring(1);
  }

  const rawTargetWeight = d.targetWeight ?? d.TargetWeight ?? d['Target Weight'] ?? null;
  const parsedTarget = rawTargetWeight !== null && rawTargetWeight !== '' ? parseFloat(rawTargetWeight) : null;

  return {
    ...d,
    roughCutNo: formattedRough,
    serialNo: formattedSerial,
    batchTotalWeight: rawBatchWeight ? parseFloat(rawBatchWeight) : null,
    targetWeight: parsedTarget && !isNaN(parsedTarget) && parsedTarget > 0 ? parsedTarget : (d.targetWeight || null),
    shape: shapeVal,
    barcode: cleanBarcode,
    receivedDate: d.receivedDate ? normalizeLocalDate(d.receivedDate) : d.receivedDate,
    dispatchedDate: d.dispatchedDate ? normalizeLocalDate(d.dispatchedDate) : (d.dispatchedDate || null)
  };
};

// Helper: Recover roughCutNo, targetWeight/perotick/color, and dispatchedDate/challanNo from histories & dispatches
export const backfillRoughFromHistories = (diamonds, histories, dispatches = []) => {
  if (!Array.isArray(diamonds)) return diamonds;
  const roughMap = {};
  const targetMap = {};
  const perotickMap = {};
  const colorMap = {};
  const dispatchDateMap = {};
  const challanMap = {};

  (Array.isArray(dispatches) ? dispatches : []).forEach((dp) => {
    const dpDate = normalizeLocalDate(dp.dispatchDate);
    const ch = dp.challanNo ? String(dp.challanNo).trim() : '';
    if (!dpDate) return;
    (dp.diamondIds || []).forEach((id) => {
      const k = String(id).trim();
      if (k) {
        dispatchDateMap[k] = dpDate;
        if (ch) challanMap[k] = ch;
      }
    });
    (dp.barcodes || []).forEach((bcRaw) => {
      const bc = String(bcRaw || '').trim().toUpperCase();
      if (bc) {
        if (!dispatchDateMap[bc]) dispatchDateMap[bc] = dpDate;
        if (ch && !challanMap[bc]) challanMap[bc] = ch;
      }
    });
    (dp.diamonds || []).forEach((snap) => {
      const k = snap.id ? String(snap.id).trim() : '';
      const bc = String(snap.barcode || '').trim().toUpperCase();
      if (k) {
        dispatchDateMap[k] = dpDate;
        if (ch) challanMap[k] = ch;
      }
      if (bc) {
        if (!dispatchDateMap[bc]) dispatchDateMap[bc] = dpDate;
        if (ch && !challanMap[bc]) challanMap[bc] = ch;
      }
    });
  });

  (Array.isArray(histories) ? histories : []).forEach((h) => {
    if (h.barcode && h.action === 'Submitted to Company' && h.date) {
      const bc = String(h.barcode).trim().toUpperCase();
      const dKey = h.diamondId ? `${h.diamondId}` : bc;
      const normDate = normalizeLocalDate(h.date);
      if (normDate) {
        if (!dispatchDateMap[dKey]) dispatchDateMap[dKey] = normDate;
        if (!dispatchDateMap[bc]) dispatchDateMap[bc] = normDate;
      }
      if (h.remarks) {
        const chMatch = String(h.remarks).match(/Challan\s*#([A-Za-z0-9_-]+)/i);
        if (chMatch && chMatch[1]) {
          if (!challanMap[dKey]) challanMap[dKey] = chMatch[1];
          if (!challanMap[bc]) challanMap[bc] = chMatch[1];
        }
      }
    }
    if (h.barcode && h.remarks && typeof h.remarks === 'string') {
      const bc = String(h.barcode).trim().toUpperCase();
      const dKey = h.diamondId ? `${h.diamondId}` : bc;

      const roughMatch = h.remarks.match(/Rough(?:\s*No|\.No|\/Cut\.No)?[:#\s]+([A-Za-z0-9_-]+)/i);
      if (roughMatch && roughMatch[1]) {
        const val = roughMatch[1].trim();
        if (val && val !== 'null' && val !== 'undefined') {
          roughMap[dKey] = val;
          if (!roughMap[bc]) roughMap[bc] = val;
        }
      }

      const targetMatch = h.remarks.match(/(?:Teyar|Target)\s*Wt[:\s]+([0-9]+(?:\.[0-9]+)?)/i);
      if (targetMatch && targetMatch[1]) {
        const tw = parseFloat(targetMatch[1]);
        if (!isNaN(tw) && tw > 0) {
          targetMap[dKey] = tw;
          if (!targetMap[bc]) targetMap[bc] = tw;
        }
      }

      const peroMatch = h.remarks.match(/Perotick[:\s]+([A-Za-z0-9_-]+)/i);
      if (peroMatch && peroMatch[1]) {
        const pv = peroMatch[1].trim().toUpperCase();
        if (pv) {
          perotickMap[dKey] = pv;
          if (!perotickMap[bc]) perotickMap[bc] = pv;
        }
      }

      const colorMatch = h.remarks.match(/Colou?r[:\s]+([A-Za-z0-9 _-]+?)(?:,|$|\s+\[)/i);
      if (colorMatch && colorMatch[1]) {
        const cv = colorMatch[1].trim().toUpperCase();
        if (cv) {
          colorMap[dKey] = cv;
          if (!colorMap[bc]) colorMap[bc] = cv;
        }
      }
    }
  });

  return diamonds.map((d) => {
    const bc = String(d.barcode || '').trim().toUpperCase();
    const dKey = d.id ? `${d.id}` : bc;
    const recoveredRough = d.roughCutNo || roughMap[dKey] || roughMap[bc];
    const recoveredTarget = d.targetWeight || targetMap[dKey] || targetMap[bc] || null;
    const recoveredPerotick = d.perotick || perotickMap[dKey] || perotickMap[bc] || '';
    const recoveredColor = d.color || d.diamondColor || colorMap[dKey] || colorMap[bc] || '';
    const recoveredDispatchDate = d.dispatchedDate
      ? normalizeLocalDate(d.dispatchedDate)
      : (d.status === 'RETURNED' ? (dispatchDateMap[dKey] || dispatchDateMap[bc] || null) : null);
    const recoveredChallan = d.challanNo || (d.status === 'RETURNED' ? (challanMap[dKey] || challanMap[bc] || '') : '');

    if (
      recoveredRough !== d.roughCutNo ||
      recoveredTarget !== d.targetWeight ||
      recoveredPerotick !== (d.perotick || '') ||
      recoveredColor !== (d.color || d.diamondColor || '') ||
      recoveredDispatchDate !== (d.dispatchedDate || null) ||
      recoveredChallan !== (d.challanNo || '')
    ) {
      return {
        ...d,
        roughCutNo: recoveredRough,
        targetWeight: recoveredTarget,
        perotick: recoveredPerotick,
        color: recoveredColor,
        dispatchedDate: recoveredDispatchDate,
        challanNo: recoveredChallan
      };
    }
    return d;
  });
};

let cachedInitialData = null;
let lastInitialDataFetchTime = 0;
const INITIAL_DATA_TTL = 60000;

const persistInitialData = (remoteData) => {
  if (!remoteData) return remoteData;
  if (Array.isArray(remoteData.diamonds)) {
    const clean = remoteData.diamonds.map(normalizeDiamond);
    remoteData.diamonds = backfillRoughFromHistories(clean, remoteData.histories || [], remoteData.dispatches || []);
  }
  cachedInitialData = remoteData;
  lastInitialDataFetchTime = Date.now();
  if (remoteData.companies) setItem(STORAGE_KEYS.COMPANIES, remoteData.companies);
  if (remoteData.workers) setItem(STORAGE_KEYS.WORKERS, remoteData.workers);
  if (remoteData.diamonds) setItem(STORAGE_KEYS.DIAMONDS, remoteData.diamonds);
  if (remoteData.statuses) setItem(STORAGE_KEYS.STATUSES, remoteData.statuses);
  if (remoteData.histories) setItem(STORAGE_KEYS.HISTORIES, remoteData.histories);
  if (remoteData.dispatches) setItem(STORAGE_KEYS.DISPATCHES, remoteData.dispatches);
  return remoteData;
};

export const apiService = {
  isRemote: () => isRemoteApiEnabled(),

  getSyncMode: () => currentSyncMode,

  setSyncMode: (_mode) => {
    // No-op — always synced with Spring Boot API
  },

  clearCache: () => {
    cachedInitialData = null;
    lastInitialDataFetchTime = 0;
    activeMutations.clear();
  },

  // Instant boot using Stale-While-Revalidate pattern backed by Spring Boot MySQL API
  getInitialData: async (forceRefresh = false) => {
    const now = Date.now();
    if (!forceRefresh && cachedInitialData && (now - lastInitialDataFetchTime < INITIAL_DATA_TTL)) {
      return cachedInitialData;
    }

    const rawHistories = getItem(STORAGE_KEYS.HISTORIES);
    const rawDispatches = getItem(STORAGE_KEYS.DISPATCHES);
    const rawDiamonds = getItem(STORAGE_KEYS.DIAMONDS).map(normalizeDiamond);
    const localData = {
      companies: getItem(STORAGE_KEYS.COMPANIES),
      workers: getItem(STORAGE_KEYS.WORKERS),
      diamonds: backfillRoughFromHistories(rawDiamonds, rawHistories, rawDispatches),
      statuses: getItem(STORAGE_KEYS.STATUSES),
      histories: rawHistories,
      dispatches: rawDispatches,
    };

    const hasLocal = localData.companies.length > 0 || localData.workers.length > 0 || localData.diamonds.length > 0;

    if (hasLocal && !cachedInitialData) {
      cachedInitialData = localData;
    }

    if (!isRemoteApiEnabled()) {
      return localData;
    }

    if (forceRefresh || !hasLocal) {
      try {
        const remoteData = await callApi('/data/initial', { method: 'GET' }, 'getInitialData');
        if (remoteData) {
          persistInitialData(remoteData);
          return { ...remoteData, _syncError: null };
        }
      } catch (err) {
        console.warn('[DIVY Sync] Initial data remote fetch failed, falling back to local cache:', err);
        return { ...localData, _syncError: err.message };
      }
      return { ...localData, _syncError: null };
    }

    callApi('/data/initial', { method: 'GET' }, 'getInitialData')
      .then((remoteData) => {
        if (remoteData) {
          persistInitialData(remoteData);
          try {
            window.dispatchEvent(new CustomEvent('divy_remote_sync', { detail: remoteData }));
          } catch (e) { }
        }
      })
      .catch((e) => {
        console.warn('[DIVY Sync] Silent background revalidation error:', e);
      });

    return { ...localData, _syncError: null };
  },

  resetDataToDefault: async () => {
    localStorage.setItem(STORAGE_KEYS.COMPANIES, JSON.stringify(INITIAL_COMPANIES));
    localStorage.setItem(STORAGE_KEYS.WORKERS, JSON.stringify(INITIAL_WORKERS));
    localStorage.setItem(STORAGE_KEYS.DIAMONDS, JSON.stringify(INITIAL_DIAMONDS));
    localStorage.setItem(STORAGE_KEYS.HISTORIES, JSON.stringify(INITIAL_HISTORIES));
    cachedInitialData = null;
    lastInitialDataFetchTime = 0;
    return true;
  },

  // ==================== COMPANIES API ====================
  getCompanies: async () => {
    const companies = await callApi('/companies', { method: 'GET' }, 'getCompanies');
    if (Array.isArray(companies)) {
      setItem(STORAGE_KEYS.COMPANIES, companies);
      return companies;
    }
    return getItem(STORAGE_KEYS.COMPANIES);
  },

  getCompanyById: async (id) => {
    return await callApi(`/companies/${encodeURIComponent(id)}`, { method: 'GET' }, 'getCompanies');
  },

  addCompany: async (companyData) => {
    const newCompany = await callApi('/companies', { method: 'POST', body: companyData }, 'addCompany');
    const companies = getItem(STORAGE_KEYS.COMPANIES);
    const updated = [newCompany, ...companies.filter((c) => c.id !== newCompany.id)];
    setItem(STORAGE_KEYS.COMPANIES, updated);
    if (cachedInitialData) cachedInitialData.companies = updated;
    return newCompany;
  },

  updateCompany: async (id, companyData) => {
    const updatedCompany = await callApi(`/companies/${encodeURIComponent(id)}`, { method: 'PUT', body: companyData }, 'updateCompany');
    const companies = getItem(STORAGE_KEYS.COMPANIES);
    const updated = companies.map((c) => (c.id === id ? { ...c, ...updatedCompany } : c));
    setItem(STORAGE_KEYS.COMPANIES, updated);
    if (cachedInitialData) cachedInitialData.companies = updated;
    return updatedCompany;
  },

  deleteCompany: async (id) => {
    const res = await callApi(`/companies/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'deleteCompany');
    const companies = getItem(STORAGE_KEYS.COMPANIES).filter((c) => c.id !== id);
    setItem(STORAGE_KEYS.COMPANIES, companies);
    if (cachedInitialData) cachedInitialData.companies = companies;
    return res || { id, deleted: true };
  },

  // ==================== WORKERS API ====================
  getWorkers: async () => {
    const workers = await callApi('/workers', { method: 'GET' }, 'getWorkers');
    if (Array.isArray(workers)) {
      setItem(STORAGE_KEYS.WORKERS, workers);
      return workers;
    }
    return getItem(STORAGE_KEYS.WORKERS);
  },

  getWorkerById: async (id) => {
    return await callApi(`/workers/${encodeURIComponent(id)}`, { method: 'GET' }, 'getWorkers');
  },

  addWorker: async (workerData) => {
    const newWorker = await callApi('/workers', { method: 'POST', body: workerData }, 'addWorker');
    const workers = getItem(STORAGE_KEYS.WORKERS);
    const updated = [newWorker, ...workers.filter((w) => w.id !== newWorker.id)];
    setItem(STORAGE_KEYS.WORKERS, updated);
    if (cachedInitialData) cachedInitialData.workers = updated;
    return newWorker;
  },

  updateWorker: async (id, workerData) => {
    const updatedWorker = await callApi(`/workers/${encodeURIComponent(id)}`, { method: 'PUT', body: workerData }, 'updateWorker');
    const workers = getItem(STORAGE_KEYS.WORKERS);
    const updated = workers.map((w) => (w.id === id ? { ...w, ...updatedWorker } : w));
    setItem(STORAGE_KEYS.WORKERS, updated);
    if (cachedInitialData) cachedInitialData.workers = updated;
    return updatedWorker;
  },

  deleteWorker: async (id) => {
    const res = await callApi(`/workers/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'deleteWorker');
    const workers = getItem(STORAGE_KEYS.WORKERS).filter((w) => w.id !== id);
    setItem(STORAGE_KEYS.WORKERS, workers);
    if (cachedInitialData) cachedInitialData.workers = workers;
    return res || { id, deleted: true };
  },

  // ==================== WORKER PAYMENTS API ====================
  getWorkerPaymentSummary: async () => {
    return await callApi('/worker-payments/summary', { method: 'GET' }, 'getWorkerPaymentSummary');
  },

  getWorkerPendingDeposits: async (workerId) => {
    return await callApi(`/worker-payments/worker/${encodeURIComponent(workerId)}/pending`, { method: 'GET' }, 'getWorkerPendingDeposits');
  },

  makeWorkerPayment: async (payload) => {
    return await callApi('/worker-payments/pay', { method: 'POST', body: payload }, 'makeWorkerPayment');
  },

  getWorkerPaymentHistory: async ({ workerId = '', status = '', fromDate = '', toDate = '' } = {}) => {
    const params = new URLSearchParams();
    if (workerId) params.set('workerId', workerId);
    if (status) params.set('status', status);
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);
    const qs = params.toString();
    return await callApi(`/worker-payments/history${qs ? `?${qs}` : ''}`, { method: 'GET' }, 'getWorkerPaymentHistory');
  },

  getWorkerPaymentDetails: async (paymentId) => {
    return await callApi(`/worker-payments/history/${encodeURIComponent(paymentId)}`, { method: 'GET' }, 'getWorkerPaymentDetails');
  },

  getWorkerRateHistory: async (workerId) => {
    return await callApi(`/worker-payments/worker/${encodeURIComponent(workerId)}/rates`, { method: 'GET' }, 'getWorkerRateHistory');
  },

  getWorkerShapeRates: async (workerId) => {
    return await callApi(`/worker-payments/worker/${encodeURIComponent(workerId)}/shape-rates`, { method: 'GET' }, 'getWorkerShapeRates');
  },

  saveWorkerShapeRates: async (workerId, rates) => {
    return await callApi(
      `/worker-payments/worker/${encodeURIComponent(workerId)}/shape-rates`,
      { method: 'PUT', body: { rates } },
      'saveWorkerShapeRates'
    );
  },

  // ==================== DIAMONDS & STATUSES API ====================
  getStatuses: async () => {
    const statuses = await callApi('/statuses', { method: 'GET' }, 'getStatuses');
    if (Array.isArray(statuses)) {
      setItem(STORAGE_KEYS.STATUSES, statuses);
      return statuses;
    }
    return getItem(STORAGE_KEYS.STATUSES);
  },

  getDiamonds: async (statusId = null) => {
    const path = statusId ? `/diamonds?statusId=${encodeURIComponent(statusId)}` : '/diamonds';
    const diamonds = await callApi(path, { method: 'GET' }, 'getDiamonds');
    if (Array.isArray(diamonds)) {
      const normalized = diamonds.map(normalizeDiamond);
      if (!statusId) setItem(STORAGE_KEYS.DIAMONDS, normalized);
      return normalized;
    }
    return getItem(STORAGE_KEYS.DIAMONDS);
  },

  getDiamondByBarcode: async (barcode) => {
    const d = await callApi(`/diamonds/barcode/${encodeURIComponent(barcode.trim())}`, { method: 'GET' }, 'getDiamonds');
    return d ? normalizeDiamond(d) : null;
  },

  receiveDiamondsBatch: async ({ companyId, receivedDate, receivedBy, remarks, diamondsList, serialNo, batchTotalWeight }) => {
    const created = await callApi(
      '/diamonds/receive-batch',
      {
        method: 'POST',
        body: { companyId, receivedDate, receivedBy, remarks, diamondsList, serialNo, batchTotalWeight },
      },
      'receiveDiamondsBatch'
    );
    const createdList = (Array.isArray(created) ? created : [created]).map(normalizeDiamond);
    const existing = getItem(STORAGE_KEYS.DIAMONDS);
    const updated = [...createdList, ...existing];
    setItem(STORAGE_KEYS.DIAMONDS, updated);
    if (cachedInitialData) cachedInitialData.diamonds = updated;
    return createdList;
  },

  updateDiamond: async (diamondData) => {
    const updatedRaw = await callApi('/diamonds', { method: 'PUT', body: diamondData }, 'updateDiamond');
    const updated = normalizeDiamond(updatedRaw);
    const diamonds = getItem(STORAGE_KEYS.DIAMONDS);
    const next = diamonds.map((d) => (d.id === updated.id || d.barcode === updated.barcode ? updated : d));
    setItem(STORAGE_KEYS.DIAMONDS, next);
    if (cachedInitialData) cachedInitialData.diamonds = next;
    return updated;
  },

  assignDiamond: async ({ diamondId, barcode, workerId, assignedBy }) => {
    const res = await callApi(
      '/diamonds/assign',
      { method: 'POST', body: { diamondId, barcode, workerId, assignedBy } },
      'assignDiamond'
    );
    const assigned = normalizeDiamond((res && Array.isArray(res.diamonds) && res.diamonds[0]) ? res.diamonds[0] : res);
    const diamonds = getItem(STORAGE_KEYS.DIAMONDS);
    const next = diamonds.map((d) =>
      (diamondId ? d.id === diamondId : d.barcode === barcode) ? { ...d, ...assigned } : d
    );
    setItem(STORAGE_KEYS.DIAMONDS, next);
    if (cachedInitialData) cachedInitialData.diamonds = next;
    return assigned;
  },

  assignDiamondsBatch: async ({ diamondIds, barcodes, workerId, assignedBy }) => {
    const res = await callApi(
      '/diamonds/assign-batch',
      { method: 'POST', body: { diamondIds, barcodes, workerId, assignedBy } },
      'assignDiamondsBatch'
    );
    const idSet = new Set((diamondIds || []).map(String));
    const barcodeSet = new Set((barcodes || []).map((b) => String(b).trim().toUpperCase()));
    const diamonds = getItem(STORAGE_KEYS.DIAMONDS).map((d) => {
      const match = idSet.size > 0
        ? idSet.has(String(d.id))
        : barcodeSet.has(String(d.barcode || '').trim().toUpperCase());
      return match
        ? {
            ...d,
            assignedWorkerId: workerId,
            assignedWorkerName: res.workerName || res.assignedWorkerName,
            assignedDate: res.assignedDate || new Date().toISOString().split('T')[0],
            status: 'ASSIGNED',
          }
        : d;
    });
    setItem(STORAGE_KEYS.DIAMONDS, diamonds);
    if (cachedInitialData) cachedInitialData.diamonds = diamonds;
    return res;
  },

  startWork: async ({ diamondId, barcode, workerId, workerName }) => {
    const updatedRaw = await callApi(
      '/diamonds/start-work',
      { method: 'POST', body: { diamondId, barcode, workerId, workerName } },
      'startWork'
    );
    const updated = normalizeDiamond(updatedRaw);
    const diamonds = getItem(STORAGE_KEYS.DIAMONDS).map((d) =>
      (d.id === updated.id || d.barcode === updated.barcode) ? { ...d, ...updated } : d
    );
    setItem(STORAGE_KEYS.DIAMONDS, diamonds);
    if (cachedInitialData) cachedInitialData.diamonds = diamonds;
    return updated;
  },

  markWorkCompleted: async ({ diamondId, barcode, workerName }) => {
    const updatedRaw = await callApi(
      '/diamonds/complete-work',
      { method: 'POST', body: { diamondId, barcode, workerName } },
      'markWorkCompleted'
    );
    const updated = normalizeDiamond(updatedRaw);
    const diamonds = getItem(STORAGE_KEYS.DIAMONDS).map((d) =>
      (d.id === updated.id || d.barcode === updated.barcode) ? { ...d, ...updated } : d
    );
    setItem(STORAGE_KEYS.DIAMONDS, diamonds);
    if (cachedInitialData) cachedInitialData.diamonds = diamonds;
    return updated;
  },

  depositDiamond: async ({ diamondId, barcode, workerName }) => {
    const updatedRaw = await callApi(
      '/diamonds/deposit',
      { method: 'POST', body: { diamondId, barcode, workerName } },
      'depositDiamond'
    );
    const updated = normalizeDiamond(updatedRaw);
    const diamonds = getItem(STORAGE_KEYS.DIAMONDS).map((d) =>
      (d.id === updated.id || d.barcode === updated.barcode) ? { ...d, ...updated } : d
    );
    setItem(STORAGE_KEYS.DIAMONDS, diamonds);
    if (cachedInitialData) cachedInitialData.diamonds = diamonds;
    return updated;
  },

  verifyDiamond: async ({ diamondId, barcode, targetWeight, actualWeight, isApproved, verifiedBy, remarks }) => {
    const updatedRaw = await callApi(
      '/diamonds/verify',
      {
        method: 'POST',
        body: { diamondId, barcode, targetWeight, actualWeight, isApproved, verifiedBy, remarks },
      },
      'verifyDiamond'
    );
    const updated = normalizeDiamond(updatedRaw);
    const diamonds = getItem(STORAGE_KEYS.DIAMONDS).map((d) =>
      (d.id === updated.id || d.barcode === updated.barcode) ? { ...d, ...updated } : d
    );
    setItem(STORAGE_KEYS.DIAMONDS, diamonds);
    if (cachedInitialData) cachedInitialData.diamonds = diamonds;
    return updated;
  },

  returnUnworkableDiamond: async ({ diamondId, barcode, returnedBy, remarks }) => {
    const updatedRaw = await callApi(
      '/diamonds/return-unworkable',
      {
        method: 'POST',
        body: { diamondId, barcode, returnedBy, remarks },
      },
      'returnUnworkableDiamond'
    );
    const updated = normalizeDiamond(updatedRaw);
    const diamonds = getItem(STORAGE_KEYS.DIAMONDS).map((d) =>
      (d.id === updated.id || d.barcode === updated.barcode) ? { ...d, ...updated } : d
    );
    setItem(STORAGE_KEYS.DIAMONDS, diamonds);
    if (cachedInitialData) cachedInitialData.diamonds = diamonds;
    return updated;
  },

  generateSynthesizedHistory: (diamond) => {
    if (!diamond) return [];
    const events = [];

    if (diamond.receivedDate) {
      events.push({
        id: `synth-rec-${diamond.id || diamond.barcode}`,
        diamondId: diamond.id || '',
        barcode: diamond.barcode,
        action: 'Diamond Received',
        performedBy: diamond.receivedBy || 'Admin Supervisor',
        date: diamond.receivedDate,
        time: '09:00 AM',
        remarks: `Received from ${diamond.companyName || 'Client Company'}. Weight: ${diamond.weight} ct`
      });
    }

    if (diamond.assignedWorkerName || diamond.assignedDate) {
      events.push({
        id: `synth-asg-${diamond.id || diamond.barcode}`,
        diamondId: diamond.id || '',
        barcode: diamond.barcode,
        action: `Assigned to ${diamond.assignedWorkerName || 'Worker'}`,
        performedBy: 'Supervisor',
        date: diamond.assignedDate || diamond.receivedDate,
        time: '10:00 AM',
        remarks: 'Assigned for diamond processing work'
      });
    }

    if (['IN PROGRESS', 'WORK COMPLETED', 'DEPOSITED', 'VERIFIED', 'COMPLETED', 'RETURNED'].includes(diamond.status)) {
      events.push({
        id: `synth-prog-${diamond.id || diamond.barcode}`,
        diamondId: diamond.id || '',
        barcode: diamond.barcode,
        action: 'Work Started',
        performedBy: diamond.assignedWorkerName || 'Worker',
        date: diamond.assignedDate || diamond.receivedDate,
        time: '11:00 AM',
        remarks: 'Artisan processing work started'
      });
    }

    if (['WORK COMPLETED', 'DEPOSITED', 'VERIFIED', 'COMPLETED', 'RETURNED'].includes(diamond.status)) {
      events.push({
        id: `synth-comp-${diamond.id || diamond.barcode}`,
        diamondId: diamond.id || '',
        barcode: diamond.barcode,
        action: 'Work Completed',
        performedBy: diamond.completedBy || diamond.assignedWorkerName || 'Worker',
        date: diamond.completedDate || diamond.assignedDate || diamond.receivedDate,
        time: '04:00 PM',
        remarks: 'Artisan finished processing, diamond ready for safe deposit'
      });
    }

    if (['DEPOSITED', 'VERIFIED', 'COMPLETED', 'RETURNED'].includes(diamond.status)) {
      events.push({
        id: `synth-dep-${diamond.id || diamond.barcode}`,
        diamondId: diamond.id || '',
        barcode: diamond.barcode,
        action: 'Diamond Deposited',
        performedBy: diamond.assignedWorkerName || 'Worker',
        date: diamond.depositedDate || diamond.completedDate || diamond.receivedDate,
        time: '05:00 PM',
        remarks: 'Returned to safe vault for verification'
      });
    }

    if (['VERIFIED', 'COMPLETED', 'RETURNED'].includes(diamond.status)) {
      events.push({
        id: `synth-ver-${diamond.id || diamond.barcode}`,
        diamondId: diamond.id || '',
        barcode: diamond.barcode,
        action: 'Barcode & Weight Verified',
        performedBy: diamond.verifiedBy || 'QC Supervisor',
        date: diamond.verifiedDate || diamond.completedDate || diamond.receivedDate,
        time: '05:30 PM',
        remarks: `Weight verified: ${diamond.actualWeight || diamond.weight} ct`
      });
    }

    if (diamond.status === 'RETURNED') {
      events.push({
        id: `synth-ret-${diamond.id || diamond.barcode}`,
        diamondId: diamond.id || '',
        barcode: diamond.barcode,
        action: 'Submitted to Company',
        performedBy: diamond.receiverName || 'Dispatch Supervisor',
        date: diamond.dispatchedDate || diamond.verifiedDate || diamond.receivedDate,
        time: '06:00 PM',
        remarks: `Returned to ${diamond.companyName || 'Company'}${diamond.challanNo ? ` under Challan #${diamond.challanNo}` : ''}`
      });
    }

    if (diamond.status === 'WORKER RETURN') {
      events.push({
        id: `synth-wret-${diamond.id || diamond.barcode}`,
        diamondId: diamond.id || '',
        barcode: diamond.barcode,
        action: 'Returned (Unable to Work)',
        performedBy: diamond.verifiedBy || 'QC Supervisor',
        date: diamond.verifiedDate || diamond.receivedDate,
        time: '06:00 PM',
        remarks: diamond.remarks || 'Returned unworked (Worker unable to work)'
      });
    }

    return events;
  },

  getLocalHistory: (diamondIdOrBarcode, diamondObj = null) => {
    const sanitizeHistoryItem = (h) => {
      if (!h) return h;
      let cleanTime = h.time;
      if (!cleanTime || String(cleanTime).includes('1899') || String(cleanTime).includes('1900')) {
        const match = String(h.id || '').match(/\d{12,13}/);
        if (match) {
          try {
            const dt = new Date(parseInt(match[0], 10));
            if (!isNaN(dt.getTime())) {
              cleanTime = dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
            }
          } catch (e) { }
        }
      }
      return { ...h, time: cleanTime };
    };

    const histories = getItem(STORAGE_KEYS.HISTORIES);
    const diamonds = getItem(STORAGE_KEYS.DIAMONDS);
    const cleanQuery = String(diamondIdOrBarcode || '').trim().toLowerCase();

    const diamond = diamondObj || diamonds.find(
      (d) => String(d.id || '').toLowerCase() === cleanQuery || String(d.barcode || '').trim().toLowerCase() === cleanQuery
    );

    const targetBarcode = String(diamond?.barcode || diamondIdOrBarcode || '').trim().toLowerCase();
    const targetId = String(diamond?.id || '').trim().toLowerCase();

    const localMatches = histories
      .filter((h) => {
        const hBarcode = String(h.barcode || '').trim().toLowerCase();
        const hDiamondId = String(h.diamondId || '').trim().toLowerCase();
        return (targetBarcode && hBarcode === targetBarcode) ||
          (targetId && hDiamondId === targetId) ||
          (cleanQuery && (hBarcode === cleanQuery || hDiamondId === cleanQuery));
      })
      .map(sanitizeHistoryItem)
      .sort((a, b) => new Date(a.date + ' ' + (a.time || '')) - new Date(b.date + ' ' + (b.time || '')));

    if (localMatches.length > 0) {
      return localMatches;
    }

    if (diamond) {
      return apiService.generateSynthesizedHistory(diamond);
    }

    return [];
  },

  getDiamondHistory: async (diamondIdOrBarcode, diamondObj = null) => {
    const immediate = apiService.getLocalHistory(diamondIdOrBarcode, diamondObj);

    if (!isRemoteApiEnabled()) {
      return immediate;
    }

    try {
      const remoteData = await callApi(
        `/histories/diamond?query=${encodeURIComponent(diamondIdOrBarcode || '')}`,
        { method: 'GET' },
        'getHistory'
      );
      if (Array.isArray(remoteData) && remoteData.length > 0) {
        const existing = getItem(STORAGE_KEYS.HISTORIES);
        const existingIds = new Set(existing.map((h) => h.id));
        remoteData.forEach((rh) => {
          if (!existingIds.has(rh.id)) existing.push(rh);
        });
        setItem(STORAGE_KEYS.HISTORIES, existing);
        return remoteData;
      }
    } catch (e) {
      console.warn('[DIVY Sync] Remote history fetch notice:', e.message);
    }

    return immediate;
  },

  // ==================== COMPANY SUBMISSION & DISPATCH API ====================
  getDispatches: async () => {
    try {
      const dispatches = await callApi('/dispatches', { method: 'GET' }, 'getDispatches');
      if (Array.isArray(dispatches)) {
        setItem(STORAGE_KEYS.DISPATCHES, dispatches);
        return dispatches;
      }
    } catch (e) {
      console.warn('[DIVY Sync] Dispatches fetch notice:', e.message);
    }
    return getItem(STORAGE_KEYS.DISPATCHES) || [];
  },

  submitDiamondsToCompany: async ({ companyId, diamondIds, barcodes, challanNo, dispatchDate, receiverName, remarks, dispatchedBy }) => {
    const newDispatch = await callApi(
      '/dispatches/submit',
      {
        method: 'POST',
        body: { companyId, diamondIds, barcodes, challanNo, dispatchDate, receiverName, remarks, dispatchedBy },
      },
      'submitDiamondsToCompany'
    );

    const dispatches = getItem(STORAGE_KEYS.DISPATCHES) || [];
    const updatedDispatches = [newDispatch, ...dispatches.filter((dp) => dp.id !== newDispatch.id)];
    setItem(STORAGE_KEYS.DISPATCHES, updatedDispatches);

    const idSet = new Set((diamondIds || []).map(String));
    const barcodeSet = new Set((barcodes || []).map((b) => String(b).toUpperCase()));
    const diamonds = getItem(STORAGE_KEYS.DIAMONDS).map((d) => {
      const isTarget = idSet.size > 0
        ? idSet.has(String(d.id))
        : barcodeSet.has(String(d.barcode || '').toUpperCase());
      return isTarget
        ? {
            ...d,
            status: 'RETURNED',
            dispatchedDate: newDispatch.dispatchDate,
            challanNo: newDispatch.challanNo,
            receiverName: newDispatch.receiverName,
            dispatchRemarks: remarks || '',
          }
        : d;
    });
    setItem(STORAGE_KEYS.DIAMONDS, diamonds);

    if (cachedInitialData) {
      cachedInitialData.diamonds = diamonds;
      cachedInitialData.dispatches = updatedDispatches;
    }

    return newDispatch;
  },

  // ==================== USER MANAGEMENT & AUTH ====================
  clearAuthTokens: () => {
    clearAuthTokens();
  },

  logoutSession: () => {
    const token = getSessionToken();
    const portalToken = (() => {
      try {
        return sessionStorage.getItem(PORTAL_TOKEN_KEY) || '';
      } catch {
        return '';
      }
    })();

    if (isRemoteApiEnabled()) {
      [token, portalToken].filter((t, idx, arr) => t && arr.indexOf(t) === idx).forEach((t) => {
        fetch(`${API_BASE_URL}/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${t}` },
        }).catch(() => {});
      });
    }

    clearAuthTokens();
    apiService.clearCache();
    try {
      [
        'divy_app_cache_v2',
        STORAGE_KEYS.COMPANIES,
        STORAGE_KEYS.WORKERS,
        STORAGE_KEYS.DIAMONDS,
        STORAGE_KEYS.STATUSES,
        STORAGE_KEYS.HISTORIES,
        STORAGE_KEYS.DISPATCHES,
      ].forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
  },

  loginUser: async (username, password) => {
    const res = await callApi('/auth/login', { method: 'POST', body: { username, password } }, 'loginUser');
    if (res && res.success && res.sessionToken) {
      try {
        localStorage.setItem(TOKEN_STORAGE_KEY, res.sessionToken);
      } catch {
        // Ignore storage errors
      }
    }
    return res;
  },

  getUsers: async () => {
    try {
      const users = await callApi('/users', { method: 'GET' }, 'getUsers');
      return Array.isArray(users) ? users : [];
    } catch (err) {
      console.warn('[DIVY Auth] Failed to fetch users from database:', err);
      return [];
    }
  },

  createUser: async (userData) => {
    return await callApi('/users', { method: 'POST', body: userData }, 'createUser');
  },

  changeUserPassword: async (username, newPassword) => {
    return await callApi('/users/password', { method: 'PUT', body: { username, newPassword } }, 'changeUserPassword');
  },

  changeUserId: async (oldUsername, newUsername) => {
    return await callApi('/users/username', { method: 'PUT', body: { oldUsername, newUsername } }, 'changeUserId');
  },

  deleteUser: async (username) => {
    return await callApi(`/users/${encodeURIComponent(username)}`, { method: 'DELETE' }, 'deleteUser');
  },

  verifyAdminAccess: async (key) => {
    try {
      const res = await callApi('/auth/verify-admin-access', { method: 'POST', body: { key } }, 'verifyAdminAccess');
      if (res && res.success && res.sessionToken) {
        try {
          sessionStorage.setItem(PORTAL_TOKEN_KEY, res.sessionToken);
        } catch {
          // Ignore storage errors
        }
      }
      return Boolean(res && res.success);
    } catch {
      return false;
    }
  },
};
