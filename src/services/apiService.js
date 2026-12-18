// API Abstraction Service Layer for DIVY IMPEX
// Connected to Java Spring Boot + MySQL REST API with HttpOnly Cookie Auth & CSRF Protection

const RAW_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api').trim();
const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, '');

const LEGACY_STORAGE_KEYS = [
  'divy_companies_v1',
  'divy_workers_v1',
  'divy_diamonds_v1',
  'divy_histories_v1',
  'divy_companies_clean',
  'divy_workers_clean',
  'divy_diamonds_clean',
  'divy_statuses_clean',
  'divy_histories_clean',
  'divy_dispatches_clean',
  'divy_sync_mode',
  'divy_app_cache_v2',
  'divy_auth_token',
  'divy_admin_portal_token',
  'divy_auth_user',
  'divy_auth_last_activity',
  'divy_auth_session_notice',
  'divy_users_directory_cache',
];

const UNAUTHENTICATED_PATHS = new Set([
  '/auth/login',
  '/auth/verify-admin-access',
  '/auth/logout',
  '/auth/csrf',
  '/health',
]);

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const purgeLegacyBrowserStorage = () => {
  try {
    LEGACY_STORAGE_KEYS.forEach((k) => {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    });
  } catch {
    // Ignore storage access errors
  }
};

let inMemoryCsrfToken = '';

const getCsrfTokenFromCookie = () => {
  if (typeof document === 'undefined' || !document.cookie) return '';
  const match = document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith('XSRF-TOKEN='));
  if (!match) return '';
  try {
    return decodeURIComponent(match.slice('XSRF-TOKEN='.length));
  } catch {
    return match.slice('XSRF-TOKEN='.length);
  }
};

const ensureCsrfToken = async () => {
  const existing = getCsrfTokenFromCookie() || inMemoryCsrfToken;
  if (existing) return existing;
  if (!isRemoteApiEnabled()) return '';
  try {
    const res = await fetch(`${API_BASE_URL}/auth/csrf`, {
      method: 'GET',
      credentials: 'include',
    });
    if (res.ok) {
      const json = await res.json();
      if (json && json.data && json.data.token) {
        inMemoryCsrfToken = json.data.token;
      }
    }
  } catch {
    // Handled by subsequent request if backend is unreachable
  }
  return getCsrfTokenFromCookie() || inMemoryCsrfToken;
};

const isRemoteApiEnabled = () => {
  return Boolean(API_BASE_URL && API_BASE_URL.startsWith('http'));
};

// In-flight mutation cache to absorb rapid multiple clicks/submissions
const activeMutations = new Map();

// Helper: Call Spring Boot REST API Endpoint with HttpOnly Cookie & CSRF Protection
const callApi = async (path, options = {}) => {
  if (!isRemoteApiEnabled()) {
    throw new Error('Backend API URL is not configured (VITE_API_BASE_URL).');
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const isUnauth = UNAUTHENTICATED_PATHS.has(normalizedPath);
  const method = (options.method || 'GET').toUpperCase();

  const handleBackendFailure = (errorMessage, status = 0) => {
    const msg = errorMessage || 'Backend API request failed';
    if (!isUnauth && (status === 401 || /^Unauthorized\b/i.test(msg))) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('divy_auth_expired', { detail: msg }));
      }
    }
    throw new Error(msg);
  };

  const executeRequest = async () => {
    let csrfToken = '';
    if (MUTATING_METHODS.has(method)) {
      csrfToken = await ensureCsrfToken();
    }

    const headers = {
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {}),
      ...(options.headers || {}),
    };

    const res = await fetch(`${API_BASE_URL}${normalizedPath}`, {
      method,
      headers,
      credentials: 'include',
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

const normalizeInitialData = (remoteData) => {
  if (!remoteData) return remoteData;
  if (Array.isArray(remoteData.diamonds)) {
    const clean = remoteData.diamonds.map(normalizeDiamond);
    remoteData.diamonds = backfillRoughFromHistories(clean, remoteData.histories || [], remoteData.dispatches || []);
  }
  cachedInitialData = remoteData;
  lastInitialDataFetchTime = Date.now();
  return remoteData;
};

export const apiService = {
  isRemote: () => isRemoteApiEnabled(),

  getSyncMode: () => 'cloud',

  setSyncMode: (_mode) => {
    // No-op — always synced with Spring Boot API
  },

  clearCache: () => {
    cachedInitialData = null;
    lastInitialDataFetchTime = 0;
    activeMutations.clear();
  },

  getInitialData: async (forceRefresh = false) => {
    const now = Date.now();
    if (!forceRefresh && cachedInitialData && (now - lastInitialDataFetchTime < INITIAL_DATA_TTL)) {
      return { ...cachedInitialData, _syncError: null };
    }

    const remoteData = await callApi('/data/initial', { method: 'GET' });
    const normalized = normalizeInitialData(remoteData || {
      companies: [],
      workers: [],
      diamonds: [],
      statuses: [],
      histories: [],
      dispatches: [],
    });
    // Purge legacy browser storage only after verified backend database response
    purgeLegacyBrowserStorage();
    return { ...normalized, _syncError: null };
  },

  resetDataToDefault: async () => {
    apiService.clearCache();
    return true;
  },

  // ==================== COMPANIES API ====================
  getCompanies: async () => {
    const companies = await callApi('/companies', { method: 'GET' });
    return Array.isArray(companies) ? companies : [];
  },

  getCompanyById: async (id) => {
    return await callApi(`/companies/${encodeURIComponent(id)}`, { method: 'GET' });
  },

  addCompany: async (companyData) => {
    const newCompany = await callApi('/companies', { method: 'POST', body: companyData });
    if (cachedInitialData && Array.isArray(cachedInitialData.companies)) {
      cachedInitialData.companies = [newCompany, ...cachedInitialData.companies.filter((c) => c.id !== newCompany.id)];
    }
    return newCompany;
  },

  updateCompany: async (id, companyData) => {
    const updatedCompany = await callApi(`/companies/${encodeURIComponent(id)}`, { method: 'PUT', body: companyData });
    if (cachedInitialData && Array.isArray(cachedInitialData.companies)) {
      cachedInitialData.companies = cachedInitialData.companies.map((c) => (c.id === id ? { ...c, ...updatedCompany } : c));
    }
    return updatedCompany;
  },

  deleteCompany: async (id) => {
    const res = await callApi(`/companies/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (cachedInitialData && Array.isArray(cachedInitialData.companies)) {
      cachedInitialData.companies = cachedInitialData.companies.filter((c) => c.id !== id);
    }
    return res || { id, deleted: true };
  },

  // ==================== WORKERS API ====================
  getWorkers: async () => {
    const workers = await callApi('/workers', { method: 'GET' });
    return Array.isArray(workers) ? workers : [];
  },

  getWorkerById: async (id) => {
    return await callApi(`/workers/${encodeURIComponent(id)}`, { method: 'GET' });
  },

  addWorker: async (workerData) => {
    const newWorker = await callApi('/workers', { method: 'POST', body: workerData });
    if (cachedInitialData && Array.isArray(cachedInitialData.workers)) {
      cachedInitialData.workers = [newWorker, ...cachedInitialData.workers.filter((w) => w.id !== newWorker.id)];
    }
    return newWorker;
  },

  updateWorker: async (id, workerData) => {
    const updatedWorker = await callApi(`/workers/${encodeURIComponent(id)}`, { method: 'PUT', body: workerData });
    if (cachedInitialData && Array.isArray(cachedInitialData.workers)) {
      cachedInitialData.workers = cachedInitialData.workers.map((w) => (w.id === id ? { ...w, ...updatedWorker } : w));
    }
    return updatedWorker;
  },

  deleteWorker: async (id) => {
    const res = await callApi(`/workers/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (cachedInitialData && Array.isArray(cachedInitialData.workers)) {
      cachedInitialData.workers = cachedInitialData.workers.filter((w) => w.id !== id);
    }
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
    const statuses = await callApi('/statuses', { method: 'GET' });
    return Array.isArray(statuses) ? statuses : [];
  },

  getDiamonds: async (statusId = null) => {
    const path = statusId ? `/diamonds?statusId=${encodeURIComponent(statusId)}` : '/diamonds';
    const diamonds = await callApi(path, { method: 'GET' });
    return Array.isArray(diamonds) ? diamonds.map(normalizeDiamond) : [];
  },

  getDiamondsPaged: async ({ page = 0, size = 50, status = '', companyId = '' } = {}) => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (status) params.set('status', status);
    if (companyId) params.set('companyId', companyId);
    const pageData = await callApi(`/diamonds/paged?${params.toString()}`, { method: 'GET' });
    if (pageData && Array.isArray(pageData.content)) {
      return { ...pageData, content: pageData.content.map(normalizeDiamond) };
    }
    return pageData;
  },

  getDiamondByBarcode: async (barcode) => {
    const d = await callApi(`/diamonds/barcode/${encodeURIComponent(barcode.trim())}`, { method: 'GET' });
    return d ? normalizeDiamond(d) : null;
  },

  receiveDiamondsBatch: async ({ companyId, receivedDate, receivedBy, remarks, diamondsList, serialNo, batchTotalWeight }) => {
    const created = await callApi('/diamonds/receive-batch', {
      method: 'POST',
      body: { companyId, receivedDate, receivedBy, remarks, diamondsList, serialNo, batchTotalWeight },
    });
    const createdList = (Array.isArray(created) ? created : [created]).map(normalizeDiamond);
    if (cachedInitialData && Array.isArray(cachedInitialData.diamonds)) {
      cachedInitialData.diamonds = [...createdList, ...cachedInitialData.diamonds];
    }
    return createdList;
  },

  updateDiamond: async (diamondData) => {
    const updatedRaw = await callApi('/diamonds', { method: 'PUT', body: diamondData });
    const updated = normalizeDiamond(updatedRaw);
    if (cachedInitialData && Array.isArray(cachedInitialData.diamonds)) {
      cachedInitialData.diamonds = cachedInitialData.diamonds.map((d) =>
        (d.id === updated.id || d.barcode === updated.barcode ? updated : d)
      );
    }
    return updated;
  },

  assignDiamond: async ({ diamondId, barcode, workerId, assignedBy }) => {
    const res = await callApi('/diamonds/assign', {
      method: 'POST',
      body: { diamondId, barcode, workerId, assignedBy },
    });
    const assigned = normalizeDiamond((res && Array.isArray(res.diamonds) && res.diamonds[0]) ? res.diamonds[0] : res);
    if (cachedInitialData && Array.isArray(cachedInitialData.diamonds)) {
      cachedInitialData.diamonds = cachedInitialData.diamonds.map((d) =>
        (diamondId ? d.id === diamondId : d.barcode === barcode) ? { ...d, ...assigned } : d
      );
    }
    return assigned;
  },

  assignDiamondsBatch: async ({ diamondIds, barcodes, workerId, assignedBy }) => {
    const res = await callApi('/diamonds/assign-batch', {
      method: 'POST',
      body: { diamondIds, barcodes, workerId, assignedBy },
    });
    const idSet = new Set((diamondIds || []).map(String));
    const barcodeSet = new Set((barcodes || []).map((b) => String(b).trim().toUpperCase()));
    if (cachedInitialData && Array.isArray(cachedInitialData.diamonds)) {
      cachedInitialData.diamonds = cachedInitialData.diamonds.map((d) => {
        const match = idSet.size > 0
          ? idSet.has(String(d.id))
          : barcodeSet.has(String(d.barcode || '').trim().toUpperCase());
        return match
          ? {
              ...d,
              assignedWorkerId: workerId,
              assignedWorkerName: res.workerName || res.assignedWorkerName,
              assignedDate: res.assignedDate || normalizeLocalDate(new Date()),
              status: 'ASSIGNED',
            }
          : d;
      });
    }
    return res;
  },

  startWork: async ({ diamondId, barcode, workerId, workerName }) => {
    const updatedRaw = await callApi('/diamonds/start-work', {
      method: 'POST',
      body: { diamondId, barcode, workerId, workerName },
    });
    const updated = normalizeDiamond(updatedRaw);
    if (cachedInitialData && Array.isArray(cachedInitialData.diamonds)) {
      cachedInitialData.diamonds = cachedInitialData.diamonds.map((d) =>
        (d.id === updated.id || d.barcode === updated.barcode) ? { ...d, ...updated } : d
      );
    }
    return updated;
  },

  markWorkCompleted: async ({ diamondId, barcode, workerName }) => {
    const updatedRaw = await callApi('/diamonds/complete-work', {
      method: 'POST',
      body: { diamondId, barcode, workerName },
    });
    const updated = normalizeDiamond(updatedRaw);
    if (cachedInitialData && Array.isArray(cachedInitialData.diamonds)) {
      cachedInitialData.diamonds = cachedInitialData.diamonds.map((d) =>
        (d.id === updated.id || d.barcode === updated.barcode) ? { ...d, ...updated } : d
      );
    }
    return updated;
  },

  depositDiamond: async ({ diamondId, barcode, workerName }) => {
    const updatedRaw = await callApi('/diamonds/deposit', {
      method: 'POST',
      body: { diamondId, barcode, workerName },
    });
    const updated = normalizeDiamond(updatedRaw);
    if (cachedInitialData && Array.isArray(cachedInitialData.diamonds)) {
      cachedInitialData.diamonds = cachedInitialData.diamonds.map((d) =>
        (d.id === updated.id || d.barcode === updated.barcode) ? { ...d, ...updated } : d
      );
    }
    return updated;
  },

  verifyDiamond: async ({ diamondId, barcode, targetWeight, actualWeight, isApproved, verifiedBy, remarks }) => {
    const updatedRaw = await callApi('/diamonds/verify', {
      method: 'POST',
      body: { diamondId, barcode, targetWeight, actualWeight, isApproved, verifiedBy, remarks },
    });
    const updated = normalizeDiamond(updatedRaw);
    if (cachedInitialData && Array.isArray(cachedInitialData.diamonds)) {
      cachedInitialData.diamonds = cachedInitialData.diamonds.map((d) =>
        (d.id === updated.id || d.barcode === updated.barcode) ? { ...d, ...updated } : d
      );
    }
    return updated;
  },

  returnUnworkableDiamond: async ({ diamondId, barcode, returnedBy, remarks }) => {
    const updatedRaw = await callApi('/diamonds/return-unworkable', {
      method: 'POST',
      body: { diamondId, barcode, returnedBy, remarks },
    });
    const updated = normalizeDiamond(updatedRaw);
    if (cachedInitialData && Array.isArray(cachedInitialData.diamonds)) {
      cachedInitialData.diamonds = cachedInitialData.diamonds.map((d) =>
        (d.id === updated.id || d.barcode === updated.barcode) ? { ...d, ...updated } : d
      );
    }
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
          } catch { }
        }
      }
      return { ...h, time: cleanTime };
    };

    const histories = cachedInitialData?.histories || [];
    const diamonds = cachedInitialData?.diamonds || [];
    const cleanQuery = String(diamondIdOrBarcode || '').trim().toLowerCase();

    const diamond = diamondObj || diamonds.find(
      (d) => String(d.id || '').toLowerCase() === cleanQuery || String(d.barcode || '').trim().toLowerCase() === cleanQuery
    );

    const targetBarcode = String(diamond?.barcode || diamondIdOrBarcode || '').trim().toLowerCase();
    const targetId = String(diamond?.id || '').trim().toLowerCase();

    const memMatches = histories
      .filter((h) => {
        const hBarcode = String(h.barcode || '').trim().toLowerCase();
        const hDiamondId = String(h.diamondId || '').trim().toLowerCase();
        return (targetBarcode && hBarcode === targetBarcode) ||
          (targetId && hDiamondId === targetId) ||
          (cleanQuery && (hBarcode === cleanQuery || hDiamondId === cleanQuery));
      })
      .map(sanitizeHistoryItem)
      .sort((a, b) => new Date(a.date + ' ' + (a.time || '')) - new Date(b.date + ' ' + (b.time || '')));

    if (memMatches.length > 0) {
      return memMatches;
    }

    if (diamond) {
      return apiService.generateSynthesizedHistory(diamond);
    }

    return [];
  },

  getHistoriesPaged: async ({ page = 0, size = 50 } = {}) => {
    return await callApi(`/histories/paged?page=${page}&size=${size}`, { method: 'GET' });
  },

  getDiamondHistory: async (diamondIdOrBarcode, diamondObj = null) => {
    const immediate = apiService.getLocalHistory(diamondIdOrBarcode, diamondObj);

    if (!isRemoteApiEnabled()) {
      return immediate;
    }

    try {
      const remoteData = await callApi(
        `/histories/diamond?query=${encodeURIComponent(diamondIdOrBarcode || '')}`,
        { method: 'GET' }
      );
      if (Array.isArray(remoteData) && remoteData.length > 0) {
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
      const dispatches = await callApi('/dispatches', { method: 'GET' });
      return Array.isArray(dispatches) ? dispatches : [];
    } catch (e) {
      console.warn('[DIVY Sync] Dispatches fetch notice:', e.message);
      return cachedInitialData?.dispatches || [];
    }
  },

  submitDiamondsToCompany: async ({ companyId, diamondIds, barcodes, challanNo, dispatchDate, receiverName, remarks, dispatchedBy }) => {
    const newDispatch = await callApi('/dispatches/submit', {
      method: 'POST',
      body: { companyId, diamondIds, barcodes, challanNo, dispatchDate, receiverName, remarks, dispatchedBy },
    });

    if (cachedInitialData) {
      const dispatches = cachedInitialData.dispatches || [];
      cachedInitialData.dispatches = [newDispatch, ...dispatches.filter((dp) => dp.id !== newDispatch.id)];

      const idSet = new Set((diamondIds || []).map(String));
      const barcodeSet = new Set((barcodes || []).map((b) => String(b).toUpperCase()));
      cachedInitialData.diamonds = (cachedInitialData.diamonds || []).map((d) => {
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
    }

    return newDispatch;
  },

  // ==================== USER MANAGEMENT & AUTH ====================
  ensureCsrf: async () => {
    return await ensureCsrfToken();
  },

  getCurrentSession: async () => {
    if (!isRemoteApiEnabled()) return null;
    try {
      const csrfToken = await ensureCsrfToken();
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        method: 'GET',
        credentials: 'include',
        headers: csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {},
      });
      if (!res.ok) return null;
      const json = await res.json();
      if (json && json.success && json.data && json.data.authenticated) {
        return json.data.user || null;
      }
      return null;
    } catch {
      return null;
    }
  },

  logoutSession: async () => {
    if (isRemoteApiEnabled()) {
      try {
        const csrfToken = await ensureCsrfToken();
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: 'POST',
          credentials: 'include',
          headers: csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {},
        });
      } catch {
        // Ignore network errors during logout cleanup
      }
    }
    apiService.clearCache();
    purgeLegacyBrowserStorage();
  },

  loginUser: async (username, password) => {
    return await callApi('/auth/login', { method: 'POST', body: { username, password } });
  },

  getUsers: async () => {
    try {
      const users = await callApi('/users', { method: 'GET' });
      return Array.isArray(users) ? users : [];
    } catch (err) {
      console.warn('[DIVY Auth] Failed to fetch users from database:', err);
      return [];
    }
  },

  createUser: async (userData) => {
    return await callApi('/users', { method: 'POST', body: userData });
  },

  changeUserPassword: async (username, newPassword) => {
    return await callApi('/users/password', { method: 'PUT', body: { username, newPassword } });
  },

  changeUserId: async (oldUsername, newUsername) => {
    return await callApi('/users/username', { method: 'PUT', body: { oldUsername, newUsername } });
  },

  deleteUser: async (username) => {
    return await callApi(`/users/${encodeURIComponent(username)}`, { method: 'DELETE' });
  },

  verifyAdminAccess: async (key) => {
    try {
      const res = await callApi('/auth/verify-admin-access', { method: 'POST', body: { key } });
      return Boolean(res && res.success);
    } catch {
      return false;
    }
  },
};
