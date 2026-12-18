import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '../services/apiService';
import { useAuth } from './AuthContext';

const DiamondContext = createContext();

export const INITIAL_DATA_QUERY_KEY = ['initialData'];

const EMPTY_INITIAL_DATA = {
  companies: [],
  workers: [],
  diamonds: [],
  statuses: [],
  histories: [],
  dispatches: [],
};

export const DiamondProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [toastMessage, setToastMessage] = useState(null);
  const toastTimerRef = useRef(null);

  const hideToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    setToastMessage({ message, type, timestamp: Date.now() });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  }, []);

  const {
    data: queryData,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: INITIAL_DATA_QUERY_KEY,
    queryFn: () => apiService.getInitialData(true),
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      apiService.clearCache();
      queryClient.removeQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    }
  }, [isAuthenticated, queryClient]);

  const data = isAuthenticated && queryData ? queryData : EMPTY_INITIAL_DATA;
  const companies = data.companies || [];
  const workers = data.workers || [];
  const diamonds = data.diamonds || [];
  const statuses = data.statuses || [];
  const dispatches = data.dispatches || [];
  const loading = isAuthenticated ? isLoading : false;
  const syncError = queryError ? (queryError.message || 'Error connecting to database') : (data._syncError || null);

  const loadData = useCallback(async () => {
    if (!isAuthenticated) return;
    apiService.clearCache();
    await refetch();
  }, [isAuthenticated, refetch]);

  const updateCache = useCallback((updater) => {
    queryClient.setQueryData(INITIAL_DATA_QUERY_KEY, (prev) => {
      const current = prev || EMPTY_INITIAL_DATA;
      return updater(current);
    });
  }, [queryClient]);

  // ==================== MUTATIONS WITH IN-MEMORY CACHE & INVALIDATION ====================
  const addCompany = async (companyData) => {
    const res = await apiService.addCompany(companyData);
    updateCache((prev) => ({
      ...prev,
      companies: [res, ...(prev.companies || []).filter((c) => c.id !== res.id)],
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast(`Company "${res.name}" added successfully!`);
    return res;
  };

  const updateCompany = async (id, companyData) => {
    const res = await apiService.updateCompany(id, companyData);
    updateCache((prev) => ({
      ...prev,
      companies: (prev.companies || []).map((c) => (c.id === id ? { ...c, ...res } : c)),
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast(`Company "${res.name || 'details'}" updated!`);
    return res;
  };

  const deleteCompany = async (id) => {
    await apiService.deleteCompany(id);
    updateCache((prev) => ({
      ...prev,
      companies: (prev.companies || []).filter((c) => c.id !== id),
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast('Company removed successfully!', 'info');
  };

  const addWorker = async (workerData) => {
    const res = await apiService.addWorker(workerData);
    updateCache((prev) => ({
      ...prev,
      workers: [res, ...(prev.workers || []).filter((w) => w.id !== res.id)],
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast(`Worker "${res.name}" added!`);
    return res;
  };

  const updateWorker = async (id, workerData) => {
    const res = await apiService.updateWorker(id, workerData);
    updateCache((prev) => ({
      ...prev,
      workers: (prev.workers || []).map((w) => (w.id === id ? { ...w, ...res } : w)),
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast(`Worker "${res.name || 'details'}" updated!`);
    return res;
  };

  const deleteWorker = async (id) => {
    await apiService.deleteWorker(id);
    updateCache((prev) => ({
      ...prev,
      workers: (prev.workers || []).filter((w) => w.id !== id),
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast('Worker removed successfully!', 'info');
  };

  const receiveBatch = async (batchData) => {
    const created = await apiService.receiveDiamondsBatch(batchData);
    const newItems = Array.isArray(created) ? created : [created];
    updateCache((prev) => ({
      ...prev,
      diamonds: [...newItems, ...(prev.diamonds || [])],
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast(`Successfully received batch of ${newItems.length} diamonds!`);
    return created;
  };

  const updateDiamond = async (diamondData) => {
    const updated = await apiService.updateDiamond(diamondData);
    updateCache((prev) => ({
      ...prev,
      diamonds: (prev.diamonds || []).map((d) => (d.id === updated.id || d.barcode === updated.barcode ? updated : d)),
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast(`Diamond ${updated.barcode} updated successfully!`, 'success');
    return updated;
  };

  const assignWorker = async ({ diamondId, barcode, workerId, assignedBy }) => {
    const res = await apiService.assignDiamond({ diamondId, barcode, workerId, assignedBy });
    updateCache((prev) => ({
      ...prev,
      diamonds: (prev.diamonds || []).map((d) =>
        (diamondId ? d.id === diamondId : d.barcode === barcode) ? { ...d, ...res } : d
      ),
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast(`Diamond ${res.barcode || barcode} assigned to ${res.assignedWorkerName}!`);
    return res;
  };

  const assignWorkersBatch = async ({ diamondIds, barcodes, workerId, assignedBy }) => {
    const res = await apiService.assignDiamondsBatch({ diamondIds, barcodes, workerId, assignedBy });
    const idSet = new Set((diamondIds || []).map(String));
    const barcodeSet = new Set((barcodes || []).map((b) => String(b).trim().toUpperCase()));

    updateCache((prev) => ({
      ...prev,
      diamonds: (prev.diamonds || []).map((d) => {
        const isTarget = idSet.size > 0
          ? idSet.has(String(d.id))
          : barcodeSet.has(String(d.barcode || '').trim().toUpperCase());

        return isTarget
          ? {
              ...d,
              assignedWorkerId: workerId,
              assignedWorkerName: res.workerName,
              assignedDate: res.assignedDate || new Date().toISOString().split('T')[0],
              status: 'ASSIGNED',
            }
          : d;
      }),
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast(`Successfully assigned ${res.assignedCount} diamonds to ${res.workerName}!`, 'success');
    return res;
  };

  const startWorkerWork = async ({ barcode, workerId }) => {
    const res = await apiService.startWork({ barcode, workerId });
    updateCache((prev) => ({
      ...prev,
      diamonds: (prev.diamonds || []).map((d) => (d.barcode === barcode ? { ...d, ...res } : d)),
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast(`Work started on diamond ${barcode}`);
    return res;
  };

  const markWorkCompleted = async ({ barcode, workerName }) => {
    const res = await apiService.markWorkCompleted({ barcode, workerName });
    updateCache((prev) => ({
      ...prev,
      diamonds: (prev.diamonds || []).map((d) => (d.barcode === barcode ? { ...d, ...res } : d)),
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast(`Diamond ${barcode} marked WORK COMPLETED!`);
    return res;
  };

  const depositDiamond = async ({ barcode, workerName }) => {
    const res = await apiService.depositDiamond({ barcode, workerName });
    updateCache((prev) => ({
      ...prev,
      diamonds: (prev.diamonds || []).map((d) => (d.barcode === barcode ? { ...d, ...res } : d)),
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast(`Diamond ${barcode} deposited for QC verification!`);
    return res;
  };

  const verifyDiamond = async (verifyPayload) => {
    const res = await apiService.verifyDiamond(verifyPayload);
    updateCache((prev) => ({
      ...prev,
      diamonds: (prev.diamonds || []).map((d) =>
        (verifyPayload.diamondId ? d.id === verifyPayload.diamondId : d.barcode === verifyPayload.barcode)
          ? { ...d, ...res }
          : d
      ),
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    if (verifyPayload.isApproved) {
      showToast(`Diamond ${verifyPayload.barcode} verified & COMPLETED!`, 'success');
    } else {
      showToast(`Diamond ${verifyPayload.barcode} rejected & sent for REWORK!`, 'warning');
    }
    return res;
  };

  const returnUnworkableDiamond = async (returnPayload) => {
    const res = await apiService.returnUnworkableDiamond(returnPayload);
    updateCache((prev) => ({
      ...prev,
      diamonds: (prev.diamonds || []).map((d) =>
        (returnPayload.diamondId ? d.id === returnPayload.diamondId : d.barcode === returnPayload.barcode)
          ? { ...d, ...res }
          : d
      ),
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast(`Diamond ${returnPayload.barcode} marked as WORKER RETURN!`, 'warning');
    return res;
  };

  const submitDiamondsToCompany = async (submissionPayload) => {
    const dispatchRecord = await apiService.submitDiamondsToCompany(submissionPayload);
    const idSet = new Set((submissionPayload.diamondIds || []).map(String));
    const barcodeSet = new Set((submissionPayload.barcodes || []).map((b) => String(b).toUpperCase()));

    updateCache((prev) => ({
      ...prev,
      diamonds: (prev.diamonds || []).map((d) => {
        const isTarget = idSet.size > 0
          ? idSet.has(String(d.id))
          : barcodeSet.has(String(d.barcode || '').toUpperCase());

        return isTarget
          ? {
              ...d,
              status: 'RETURNED',
              dispatchedDate: dispatchRecord.dispatchDate,
              challanNo: dispatchRecord.challanNo,
              receiverName: dispatchRecord.receiverName,
            }
          : d;
      }),
      dispatches: [dispatchRecord, ...(prev.dispatches || []).filter((dp) => dp.id !== dispatchRecord.id)],
    }));
    queryClient.invalidateQueries({ queryKey: INITIAL_DATA_QUERY_KEY });
    showToast(`Successfully returned ${dispatchRecord.diamondsCount} diamonds to ${dispatchRecord.companyName}!`, 'success');
    return dispatchRecord;
  };

  const resetAllData = async () => {
    await apiService.resetDataToDefault();
    queryClient.setQueryData(INITIAL_DATA_QUERY_KEY, EMPTY_INITIAL_DATA);
    showToast('Clean state restored successfully!', 'info');
  };

  // Helper metrics calculations
  const getKpis = () => {
    const totalCompanies = companies.length;
    const workableDiamonds = diamonds.filter((d) => d.status !== 'WORKER RETURN');
    const totalDiamonds = workableDiamonds.length;

    const today = new Date().toISOString().split('T')[0];
    const todaysReceived = workableDiamonds.filter((d) => d.receivedDate === today).length;

    const submitted = workableDiamonds.filter((d) => d.status === 'RETURNED').length;
    const activeInFactory = workableDiamonds.filter((d) => d.status !== 'RETURNED').length;

    const completed = workableDiamonds.filter((d) => ['COMPLETED', 'VERIFIED'].includes(d.status)).length;
    const inProduction = workableDiamonds.filter((d) => ['IN PROGRESS', 'WORK COMPLETED'].includes(d.status)).length;
    const pending = workableDiamonds.filter((d) => ['RECEIVED', 'ASSIGNED', 'DEPOSITED', 'REWORK'].includes(d.status)).length;
    const workCompleted = workableDiamonds.filter((d) => d.status === 'WORK COMPLETED').length;
    const deposited = workableDiamonds.filter((d) => d.status === 'DEPOSITED').length;
    const verified = workableDiamonds.filter((d) => d.status === 'VERIFIED').length;
    const workerReturn = diamonds.filter((d) => d.status === 'WORKER RETURN').length;

    return {
      totalCompanies,
      totalDiamonds,
      activeInFactory,
      submitted,
      todaysReceived,
      pending,
      inProduction,
      workCompleted,
      deposited,
      verified,
      completed,
      workerReturn
    };
  };

  return (
    <DiamondContext.Provider
      value={{
        companies,
        workers,
        diamonds,
        statuses,
        loading,
        syncError,
        toastMessage,
        showToast,
        hideToast,
        loadData,
        addCompany,
        updateCompany,
        deleteCompany,
        addWorker,
        updateWorker,
        deleteWorker,
        receiveBatch,
        updateDiamond,
        assignWorker,
        assignWorkersBatch,
        startWorkerWork,
        markWorkCompleted,
        depositDiamond,
        verifyDiamond,
        returnUnworkableDiamond,
        dispatches,
        submitDiamondsToCompany,
        resetAllData,
        getKpis
      }}
    >
      {children}
    </DiamondContext.Provider>
  );
};

export const useDiamonds = () => {
  const context = useContext(DiamondContext);
  if (!context) {
    throw new Error('useDiamonds must be used within DiamondProvider');
  }
  return context;
};
