import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import PrivateLayout from '../../layouts/PrivateLayout';
import Badge from '../../components/common/Badge';
import { useDiamonds } from '../../context/DiamondContext';
import { useAuth } from '../../context/AuthContext';
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Scale,
  Barcode,
  RotateCcw,
  X
} from 'lucide-react';

const DepositVerification = () => {
  const { diamonds, verifyDiamond, returnUnworkableDiamond } = useDiamonds();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [inputBarcode, setInputBarcode] = useState(searchParams.get('barcode') || '');
  const [scannedDiamond, setScannedDiamond] = useState(() => {
    const q = searchParams.get('barcode');
    if (q) {
      const found = diamonds.find((d) => String(d.barcode || '').toLowerCase() === q.toLowerCase());
      if (
        found &&
        (found.assignedWorkerId || (found.assignedWorkerName && found.assignedWorkerName.toLowerCase() !== 'unassigned')) &&
        !['RECEIVED', 'COMPLETED', 'RETURNED', 'WORKER RETURN'].includes(found.status)
      ) {
        return found;
      }
    }
    return null;
  });

  const [targetWeightInput, setTargetWeightInput] = useState(() =>
    scannedDiamond?.targetWeight ? String(scannedDiamond.targetWeight) : ''
  );
  const [actualWeight, setActualWeight] = useState(() =>
    scannedDiamond
      ? (scannedDiamond.actualWeight ? String(scannedDiamond.actualWeight) : (scannedDiamond.targetWeight ? String(scannedDiamond.targetWeight) : ''))
      : ''
  );

  const populateInspectionWeights = (diamondObj) => {
    const tVal = diamondObj?.targetWeight ? String(diamondObj.targetWeight) : '';
    const aVal = diamondObj?.actualWeight
      ? String(diamondObj.actualWeight)
      : (diamondObj?.targetWeight ? String(diamondObj.targetWeight) : '');
    setTargetWeightInput(tVal);
    setActualWeight(aVal);
  };
  const [verificationRemarks, setVerificationRemarks] = useState('');
  const [showReturnConfirm, setShowReturnConfirm] = useState(false);
  const [returnRemarks, setReturnRemarks] = useState('');
  const [isReturning, setIsReturning] = useState(false);
  const [queueStatusFilter, setQueueStatusFilter] = useState('PENDING');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchWrapperRef = useRef(null);

  // Close suggestions on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter ONLY diamonds currently assigned to a worker that are active (NOT returned, NOT unassigned, NOT already verified)
  const cleanQuery = inputBarcode.trim().toLowerCase();
  const suggestions = useMemo(() => {
    if (cleanQuery.length < 2) return [];
    return diamonds.filter((d) => {
      // 1. Must be assigned to an artisan worker
      const isAssigned = Boolean(
        d.assignedWorkerId ||
        (d.assignedWorkerName && String(d.assignedWorkerName).trim().toLowerCase() !== 'unassigned')
      );
      if (!isAssigned) return false;

      // 2. Must NOT be RETURNED (already dispatched/returned to client company)
      if (d.status === 'RETURNED') return false;

      // 3. Must NOT be RECEIVED (not yet assigned)
      if (d.status === 'RECEIVED') return false;

      // 4. Must NOT be COMPLETED or WORKER RETURN (already verified/returned in QC)
      if (d.status === 'COMPLETED' || d.status === 'WORKER RETURN') return false;

      const bc = String(d.barcode || '').toLowerCase();
      const rough = String(d.roughCutNo || '').toLowerCase();
      const serial = String(d.serialNo || '').toLowerCase();
      const shape = String(d.shape || d.size || '').toLowerCase();
      return bc.includes(cleanQuery) || rough.includes(cleanQuery) || serial.includes(cleanQuery) || shape.includes(cleanQuery);
    });
  }, [diamonds, cleanQuery]);

  const handleSelectSuggestion = (d) => {
    setInputBarcode(d.barcode);
    setShowSuggestions(false);
    setError('');
    setSuccessMsg('');
    setShowReturnConfirm(false);
    setReturnRemarks('');

    if (d.status === 'COMPLETED' || d.status === 'RETURNED' || d.status === 'WORKER RETURN') {
      setScannedDiamond(null);
      setError(`Diamond "${d.barcode}" has already been processed (Status: ${d.status}).`);
      return;
    }

    setScannedDiamond(d);
    populateInspectionWeights(d);
  };

  const handleScanOrSearch = (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setShowReturnConfirm(false);
    setReturnRemarks('');

    if (!inputBarcode.trim()) {
      setError('Please enter or scan a barcode number.');
      return;
    }

    const q = inputBarcode.trim().toLowerCase();
    const matches = diamonds.filter(
      (d) => String(d.barcode || '').toLowerCase() === q
    );

    if (matches.length === 0) {
      setScannedDiamond(null);
      setError(`No diamond record found with barcode: "${inputBarcode}"`);
      return;
    }

    // Filter active assigned matches first (in case multiple stones share the same barcode)
    const activeAssignedMatches = matches.filter((d) => {
      const isAssigned = Boolean(
        d.assignedWorkerId ||
        (d.assignedWorkerName && String(d.assignedWorkerName).toLowerCase() !== 'unassigned')
      );
      return isAssigned && d.status !== 'RECEIVED' && d.status !== 'COMPLETED' && d.status !== 'RETURNED' && d.status !== 'WORKER RETURN';
    });

    if (activeAssignedMatches.length > 1) {
      setShowSuggestions(true);
      setSuccessMsg(`Multiple active diamonds found for barcode "${inputBarcode.toUpperCase()}". Please select the exact stone from the dropdown list.`);
      return;
    }

    const matched = activeAssignedMatches.length === 1 ? activeAssignedMatches[0] : matches[0];

    // Business Rule Check: Only diamonds assigned to a worker can be verified in QC
    const isWorkerAssigned = Boolean(
      matched.assignedWorkerId ||
      (matched.assignedWorkerName && matched.assignedWorkerName.toLowerCase() !== 'unassigned')
    );

    if (!isWorkerAssigned || matched.status === 'RECEIVED') {
      setScannedDiamond(null);
      setError(
        `Barcode "${matched.barcode}" has NOT been assigned to any artisan worker yet (Status: ${matched.status}). Only diamonds that have been assigned to a worker can be verified in QC.`
      );
      return;
    }

    if (matched.status === 'COMPLETED' || matched.status === 'RETURNED' || matched.status === 'WORKER RETURN') {
      setScannedDiamond(null);
      setError(`Diamond "${matched.barcode}" has already been processed (Status: ${matched.status}).`);
      return;
    }

    setScannedDiamond(matched);
    populateInspectionWeights(matched);
  };

  const origW = scannedDiamond ? parseFloat(scannedDiamond.weight) : 0;
  const parsedTargetW = parseFloat(targetWeightInput);
  const parsedActualW = parseFloat(actualWeight);
  const actW = !isNaN(parsedActualW) && parsedActualW > 0
    ? parsedActualW
    : (!isNaN(parsedTargetW) && parsedTargetW > 0 ? parsedTargetW : 0);
  const weightDiff = (origW - actW).toFixed(3);
  const percentLoss = origW > 0 ? (((origW - actW) / origW) * 100).toFixed(2) : 0;

  // Weight tolerance check (e.g. normal polishing loss is 0.5% - 5%, loss > 15% is flagged)
  const isNormalWeightLoss = actW > 0 && actW <= origW && percentLoss <= 10;
  const isMajorWeightMismatch = actW <= 0 || actW > origW || percentLoss > 10;

  const handleConfirmVerification = async (isApproved) => {
    if (!scannedDiamond) return;
    const rawActual = actualWeight !== '' ? parseFloat(actualWeight) : NaN;
    const rawTarget = targetWeightInput !== '' ? parseFloat(targetWeightInput) : NaN;
    const resolvedActual = !isNaN(rawActual) && rawActual > 0 ? rawActual : rawTarget;

    if (!resolvedActual || isNaN(resolvedActual) || resolvedActual <= 0) {
      setError('Please enter a valid positive Actual Weight or Target Weight (e.g. 0.485 ct).');
      return;
    }

    try {
      await verifyDiamond({
        diamondId: scannedDiamond.id,
        barcode: scannedDiamond.barcode,
        targetWeight: !isNaN(rawTarget) && rawTarget > 0 ? rawTarget : undefined,
        actualWeight: resolvedActual,
        isApproved,
        verifiedBy: user?.name || 'QC Supervisor',
        remarks: verificationRemarks || (isApproved ? 'Passed dual carat scale verification' : 'Failed weight loss tolerance check')
      });

      setSuccessMsg(
        isApproved
          ? `Diamond ${scannedDiamond.barcode} successfully VERIFIED & COMPLETED!`
          : `Diamond ${scannedDiamond.barcode} flagged & returned for REWORK!`
      );
      setScannedDiamond(null);
      setInputBarcode('');
      setTargetWeightInput('');
      setActualWeight('');
      setVerificationRemarks('');
      setShowReturnConfirm(false);
      setReturnRemarks('');
    } catch (err) {
      setError(err.message || 'Verification failed.');
    }
  };

  const handleConfirmWorkerReturn = async () => {
    if (!scannedDiamond) return;
    setIsReturning(true);
    setError('');
    try {
      const reason = (returnRemarks || verificationRemarks || '').trim() || 'Returned unworked (Worker unable to work)';
      await returnUnworkableDiamond({
        diamondId: scannedDiamond.id,
        barcode: scannedDiamond.barcode,
        returnedBy: user?.name || 'QC Supervisor',
        remarks: reason
      });

      setSuccessMsg(
        `Diamond ${scannedDiamond.barcode} marked as WORKER RETURN (unable to work). Excluded from production counts & weight totals.`
      );
      setScannedDiamond(null);
      setInputBarcode('');
      setActualWeight('');
      setVerificationRemarks('');
      setReturnRemarks('');
      setShowReturnConfirm(false);
    } catch (err) {
      setError(err.message || 'Failed to mark diamond as returned.');
    } finally {
      setIsReturning(false);
    }
  };

  // Pending deposit queue & Worker Returned queue
  const pendingDeposits = diamonds.filter((d) => d.status === 'DEPOSITED' || d.status === 'WORK COMPLETED');
  const workerReturnedList = diamonds.filter((d) => d.status === 'WORKER RETURN');
  const queueDiamonds = queueStatusFilter === 'WORKER RETURN' ? workerReturnedList : pendingDeposits;

  return (
    <PrivateLayout title="Diamond Deposit & QC Scale Verification">
      <div className="row g-4">
        {/* Verification Console Form */}
        <div className="col-lg-7">
          <div className="card card-custom p-3 p-sm-4 shadow-sm h-100">
            <div className="d-flex align-items-center mb-4">
              <div className="p-2.5 p-sm-3 bg-navy text-warning rounded-3 me-3 flex-shrink-0" style={{ backgroundColor: '#0A192F' }}>
                <ShieldCheck size={22} />
              </div>
              <div>
                <h5 className="font-heading fw-bold text-navy mb-1 mb-sm-0" style={{ color: '#0A192F' }}>
                  QC Barcode & Scale Weight Verification
                </h5>
                <small className="text-muted d-block d-sm-inline">Scan diamond barcode and compare scale carats against inward specs.</small>
              </div>
            </div>

            {error && (
              <div className="alert alert-danger d-flex align-items-center mb-3" role="alert">
                <AlertTriangle size={18} className="me-2 flex-shrink-0" />
                <div>{error}</div>
              </div>
            )}

            {successMsg && (
              <div className="alert alert-success d-flex align-items-center mb-3" role="alert">
                <CheckCircle2 size={18} className="me-2 flex-shrink-0" />
                <div>{successMsg}</div>
              </div>
            )}

            {/* Barcode Search Box with Dynamic Autocomplete */}
            <form onSubmit={handleScanOrSearch} className="mb-4 position-relative" ref={searchWrapperRef}>
              <label className="form-label font-heading fw-bold">1. Enter or Scan Barcode</label>
              <div className="d-flex flex-column flex-sm-row gap-2">
                <div className="position-relative flex-grow-1">
                  <Barcode size={18} className="position-absolute top-50 start-0 translate-middle-y ms-3 text-muted" />
                  <input
                    type="text"
                    className="form-control form-control-lg ps-5 text-uppercase fw-bold text-navy"
                    placeholder="e.g. KGK003 or RSB010..."
                    value={inputBarcode}
                    autoComplete="off"
                    onChange={(e) => {
                      const val = e.target.value;
                      setInputBarcode(val);
                      setShowSuggestions(true);
                      if (!val.trim()) {
                        setScannedDiamond(null);
                        setActualWeight('');
                        setError('');
                        setSuccessMsg('');
                      }
                    }}
                    onFocus={() => {
                      if (inputBarcode.trim().length >= 2) {
                        setShowSuggestions(true);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setShowSuggestions(false);
                      }
                    }}
                  />
                  {inputBarcode && (
                    <button
                      type="button"
                      className="btn btn-sm btn-link position-absolute top-50 end-0 translate-middle-y me-2 text-muted p-1 text-decoration-none"
                      style={{ zIndex: 5 }}
                      onClick={() => {
                        setInputBarcode('');
                        setScannedDiamond(null);
                        setActualWeight('');
                        setError('');
                        setSuccessMsg('');
                        setShowSuggestions(false);
                      }}
                      title="Clear field"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
                <button type="submit" className="btn btn-navy px-4 font-heading fw-bold text-nowrap w-100 w-sm-auto d-flex align-items-center justify-content-center py-2.5">
                  <Search size={16} className="me-1.5" /> Scan & Lookup
                </button>
              </div>

              {/* Dynamic Suggestions Dropdown for Active Assigned Diamonds */}
              {showSuggestions && cleanQuery.length >= 2 && (
                <div
                  className="position-absolute start-0 bg-white border rounded-3 shadow-lg mt-1 overflow-hidden"
                  style={{
                    top: '100%',
                    zIndex: 1050,
                    width: '100%',
                    minWidth: '320px',
                    boxShadow: '0 14px 35px rgba(0,0,0,0.12)'
                  }}
                >
                  <div className="p-2.5 bg-light border-bottom d-flex align-items-center justify-content-between px-3">
                    <span className="small text-muted fw-bold text-uppercase" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                      Active Assigned Diamonds ({suggestions.length})
                    </span>
                    <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                      Click diamond to inspect & verify
                    </span>
                  </div>

                  <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    {suggestions.length === 0 ? (
                      <div className="p-3 text-center text-muted small">
                        No active assigned diamonds matching "<strong>{inputBarcode}</strong>".
                      </div>
                    ) : (
                      suggestions.map((d) => (
                        <div
                          key={d.id || d.barcode}
                          className="p-3 border-bottom d-flex align-items-center justify-content-between text-start"
                          style={{ cursor: 'pointer', transition: 'background-color 0.15s ease' }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
                          onClick={() => handleSelectSuggestion(d)}
                        >
                          <div className="d-flex align-items-center gap-2.5 me-3">
                            <div>
                              <div className="d-flex align-items-center flex-wrap gap-1.5">
                                <span className="fw-bold font-heading fs-6" style={{ color: '#0A192F' }}>
                                  {d.barcode}
                                </span>
                                {d.serialNo && (
                                  <span
                                    className="badge font-mono rounded-pill px-2 py-0.5"
                                    style={{
                                      backgroundColor: '#FEF3C7',
                                      color: '#92400E',
                                      border: '1px solid #FDE68A',
                                      fontSize: '0.72rem',
                                      fontWeight: 600
                                    }}
                                  >
                                    Sr: #{d.serialNo}
                                  </span>
                                )}
                                {d.roughCutNo && (
                                  <span className="badge bg-light text-secondary border font-mono fw-normal" style={{ fontSize: '0.72rem' }}>
                                    #{d.roughCutNo}
                                  </span>
                                )}
                                {(d.shape || d.size) && (
                                  <span className="badge bg-info bg-opacity-10 text-navy border font-mono" style={{ fontSize: '0.72rem' }}>
                                    {d.shape || d.size}
                                  </span>
                                )}
                              </div>
                              <div className="text-muted mt-0.5" style={{ fontSize: '0.8rem' }}>
                                Worker: <span className="text-dark fw-semibold">{d.assignedWorkerName}</span> • <span className="text-primary fw-semibold">{d.companyCode || d.companyName || 'DIVY'}</span> • <span className="fw-semibold text-dark">{d.weight} ct</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex-shrink-0">
                            <Badge status={d.status} />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </form>

            {/* Display Diamond Inspection Card */}
            {scannedDiamond ? (
              <div className="border rounded-3 p-3 p-sm-4 bg-light position-relative">
                <div className="d-flex justify-content-between align-items-start mb-3 border-bottom pb-3">
                  <div>
                    <span className="text-uppercase text-muted small d-block">Found Diamond Spec</span>
                    <div className="d-flex align-items-center flex-wrap gap-2">
                      <h4 className="font-heading fw-bold text-navy mb-0" style={{ color: '#0A192F' }}>
                        {scannedDiamond.barcode}
                      </h4>
                      {scannedDiamond.serialNo ? (
                        <span
                          className="badge font-mono rounded-pill px-2.5 py-1"
                          style={{
                            backgroundColor: '#FEF3C7',
                            color: '#92400E',
                            border: '1px solid #FDE68A',
                            fontSize: '0.75rem',
                            fontWeight: 600
                          }}
                        >
                          Sr: #{scannedDiamond.serialNo}
                        </span>
                      ) : null}
                      {scannedDiamond.roughCutNo ? (
                        <span
                          className="badge font-mono rounded-pill px-2.5 py-1"
                          style={{
                            backgroundColor: '#FFFFFF',
                            color: '#334155',
                            border: '1px solid #CBD5E1',
                            fontSize: '0.75rem',
                            fontWeight: 600
                          }}
                        >
                          Rough: #{scannedDiamond.roughCutNo}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <Badge status={scannedDiamond.status} />
                </div>

                <div className="row g-3 mb-4">
                  <div className="col-6 col-md-4">
                    <span className="text-muted small d-block">Client Company</span>
                    <span className="fw-bold text-dark">{scannedDiamond.companyName} ({scannedDiamond.companyCode})</span>
                  </div>
                  <div className="col-6 col-md-4">
                    <span className="text-muted small d-block">Diamond Shape</span>
                    <span className="fw-semibold text-dark">{scannedDiamond.shape || scannedDiamond.size || '-'}</span>
                  </div>
                  <div className="col-6 col-md-4">
                    <span className="text-muted small d-block">Original Weight</span>
                    <span className="fw-bold text-navy fs-5 font-mono">{scannedDiamond.weight} ct</span>
                  </div>
                  <div className="col-6 col-md-4">
                    <span className="text-muted small d-block">Target Weight</span>
                    <span className="fw-bold text-primary fs-5 font-mono">
                      {targetWeightInput ? `${targetWeightInput} ct` : (scannedDiamond.targetWeight ? `${scannedDiamond.targetWeight} ct` : '—')}
                    </span>
                  </div>
                  <div className="col-6 col-md-4">
                    <span className="text-muted small d-block">Actual Scale Weight</span>
                    <span className="fw-bold text-success fs-5 font-mono">
                      {actualWeight
                        ? `${actualWeight} ct`
                        : (targetWeightInput
                          ? `${targetWeightInput} ct`
                          : (scannedDiamond.actualWeight ? `${scannedDiamond.actualWeight} ct` : '—'))}
                    </span>
                  </div>
                  <div className="col-6 col-md-4">
                    <span className="text-muted small d-block">Assigned Artisan</span>
                    <span className="fw-semibold text-dark">{scannedDiamond.assignedWorkerName || 'Unassigned'}</span>
                  </div>
                  {(scannedDiamond.perotick || scannedDiamond.color || scannedDiamond.diamondColor) && (
                    <div className="col-12 pt-2 border-top">
                      <div className="d-flex flex-wrap gap-3 align-items-center">
                        {scannedDiamond.perotick && (
                          <div className="d-flex align-items-center">
                            <span className="text-muted small me-1.5 fw-semibold">Perotick:</span>
                            <span className="badge bg-white text-navy border font-mono fw-bold px-2.5 py-1">
                              {scannedDiamond.perotick}
                            </span>
                          </div>
                        )}
                        {(scannedDiamond.color || scannedDiamond.diamondColor) && (
                          <div className="d-flex align-items-center">
                            <span className="text-muted small me-1.5 fw-semibold">Diamond Colour:</span>
                            <span className="badge bg-white text-navy border font-mono fw-bold px-2.5 py-1">
                              {scannedDiamond.color || scannedDiamond.diamondColor}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Target & Actual Scale Weight Input */}
                <div className="card p-3 border-warning bg-white mb-4">
                  <h6 className="fw-bold text-navy mb-2 d-flex align-items-center">
                    <Scale size={18} className="me-2 text-warning" /> 2. Target &amp; Measured Scale Carat Weight
                  </h6>

                  <div className="row g-3 align-items-end">
                    <div className="col-12 col-sm-6 col-md-4">
                      <label className="form-label small text-muted">Target Weight (ct)</label>
                      <input
                        type="number"
                        step="0.001"
                        className="form-control form-control-lg fw-bold text-primary font-mono"
                        placeholder="e.g. 0.320"
                        value={targetWeightInput}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          const prevTarget = targetWeightInput;
                          setTargetWeightInput(nextVal);
                          if (actualWeight === '' || actualWeight === prevTarget) {
                            setActualWeight(nextVal);
                          }
                        }}
                      />
                    </div>

                    <div className="col-12 col-sm-6 col-md-4">
                      <label className="form-label small text-muted">Actual Scale Weight (ct)</label>
                      <input
                        type="number"
                        step="0.001"
                        className="form-control form-control-lg fw-bold text-navy font-mono"
                        placeholder={targetWeightInput ? targetWeightInput : 'e.g. 0.485'}
                        value={actualWeight}
                        onChange={(e) => setActualWeight(e.target.value)}
                      />
                    </div>

                    <div className="col-12 col-md-4">
                      <div className="p-2.5 bg-light rounded-3 border">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="text-muted small">Loss vs Rough:</span>
                          {actW > 0 ? (
                            <span className={`fw-bold font-mono ${isMajorWeightMismatch ? 'text-danger' : 'text-success'}`}>
                              {weightDiff} ct ({percentLoss}%)
                            </span>
                          ) : (
                            <span className="fw-bold font-mono text-muted">—</span>
                          )}
                        </div>
                        {(targetWeightInput || scannedDiamond.targetWeight) && (
                          <div className="d-flex justify-content-between align-items-center pt-1 border-top">
                            <span className="text-muted small">Diff vs Target:</span>
                            {actW > 0 ? (() => {
                              const tW = parseFloat(targetWeightInput || scannedDiamond.targetWeight) || 0;
                              const diff = actW - tW;
                              return (
                                <span className={`fw-bold font-mono ${diff >= 0 ? 'text-success' : 'text-warning'}`}>
                                  {diff > 0 ? `+${diff.toFixed(3)}` : diff.toFixed(3)} ct
                                </span>
                              );
                            })() : (
                              <span className="fw-bold font-mono text-muted">—</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Verification Check Indicators */}
                  <div className="d-flex flex-wrap gap-2 gap-sm-3 mt-3 pt-3 border-top">
                    <div className="d-flex align-items-center">
                      <CheckCircle2 size={16} className="text-success me-1" />
                      <span className="small fw-semibold">Barcode Match: PASS</span>
                    </div>
                    <div className="d-flex align-items-center">
                      {actW <= 0 ? (
                        <span className="small fw-semibold text-muted">Weight Check: Enter Scale / Target Weight</span>
                      ) : isMajorWeightMismatch ? (
                        <>
                          <AlertTriangle size={16} className="text-danger me-1" />
                          <span className="small fw-semibold text-danger">Weight Check: FLAGGED (Excess Loss)</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={16} className="text-success me-1" />
                          <span className="small fw-semibold text-success">Weight Check: VERIFIED (Normal Range)</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="form-label">QC Inspector Remarks</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter inspection audit remarks..."
                    value={verificationRemarks}
                    onChange={(e) => setVerificationRemarks(e.target.value)}
                  />
                </div>

                {/* Actions (3 balanced medium-size buttons in a row) */}
                <div className="row g-2">
                  <div className="col-12 col-sm-4">
                    <button
                      type="button"
                      className="btn btn-success w-100 py-2 px-2.5 font-heading fw-bold shadow-sm d-inline-flex align-items-center justify-content-center text-nowrap"
                      style={{ fontSize: '0.84rem' }}
                      onClick={() => handleConfirmVerification(true)}
                    >
                      <CheckCircle2 size={16} className="me-1.5 flex-shrink-0" />
                      <span>Confirm COMPLETED</span>
                    </button>
                  </div>
                  <div className="col-12 col-sm-4">
                    <button
                      type="button"
                      className="btn btn-outline-danger w-100 py-2 px-2.5 font-heading fw-bold d-inline-flex align-items-center justify-content-center text-nowrap"
                      style={{ fontSize: '0.84rem' }}
                      onClick={() => handleConfirmVerification(false)}
                    >
                      <XCircle size={16} className="me-1.5 flex-shrink-0" />
                      <span>Send for REWORK</span>
                    </button>
                  </div>
                  <div className="col-12 col-sm-4">
                    <button
                      type="button"
                      className="btn w-100 py-2 px-2.5 font-heading fw-bold d-inline-flex align-items-center justify-content-center text-nowrap"
                      style={{
                        fontSize: '0.84rem',
                        backgroundColor: showReturnConfirm ? '#EA580C' : '#FFF7ED',
                        color: showReturnConfirm ? '#FFFFFF' : '#C2410C',
                        border: '1px solid #FDBA74'
                      }}
                      onClick={() => {
                        setReturnRemarks(verificationRemarks || 'Worker not capable of working on this diamond');
                        setShowReturnConfirm((prev) => !prev);
                      }}
                      title="Return diamond unworked (Worker unable to work)"
                    >
                      <RotateCcw size={16} className="me-1.5 flex-shrink-0" />
                      <span>Return Diamond</span>
                    </button>
                  </div>
                </div>

                {/* Inline Confirmation Panel for Worker Unworkable Return */}
                {showReturnConfirm && (
                  <div className="mt-3 p-3 rounded-3 border" style={{ backgroundColor: '#FFF7ED', borderColor: '#FDBA74' }}>
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="fw-bold small" style={{ color: '#9A3412' }}>
                        <RotateCcw size={15} className="me-1.5" />
                        Confirm Return to Company (Unable to Work)
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm btn-link text-muted p-0 text-decoration-none"
                        onClick={() => setShowReturnConfirm(false)}
                      >
                        <X size={15} />
                      </button>
                    </div>
                    <p className="small text-muted mb-2">
                      Returning <strong>{scannedDiamond.barcode}</strong> ({scannedDiamond.weight} ct) as unworked. It will appear cleanly in Diamond List and Company profile without counting toward workable stock weight or total diamonds.
                    </p>
                    <div className="mb-2.5">
                      <label className="form-label small fw-semibold mb-1" style={{ color: '#9A3412' }}>
                        Return Reason / Remarks
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm bg-white"
                        placeholder="e.g. Worker unable to process / stone crack risk..."
                        value={returnRemarks}
                        onChange={(e) => setReturnRemarks(e.target.value)}
                      />
                    </div>
                    <div className="d-flex justify-content-end gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-light border px-3"
                        onClick={() => setShowReturnConfirm(false)}
                        disabled={isReturning}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm fw-bold px-3 text-white"
                        style={{ backgroundColor: '#EA580C', borderColor: '#EA580C' }}
                        onClick={handleConfirmWorkerReturn}
                        disabled={isReturning}
                      >
                        {isReturning ? 'Returning...' : 'Confirm Return Diamond'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-5 bg-light rounded-3 border text-muted">
                <Scale size={48} className="text-secondary opacity-50 mb-3" />
                <h6>No diamond selected for inspection.</h6>
                <small>Enter a barcode above or select from the pending queue on the right.</small>
              </div>
            )}
          </div>
        </div>

        {/* Pending Deposit Queue Table */}
        <div className="col-lg-5">
          <div className="card card-custom p-3 p-sm-4 shadow-sm h-100">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <h6 className="font-heading fw-bold text-navy mb-0" style={{ color: '#0A192F' }}>
                {queueStatusFilter === 'WORKER RETURN'
                  ? `Returned (Unable to Work) (${workerReturnedList.length})`
                  : `Pending QC Verification Queue (${pendingDeposits.length})`}
              </h6>

              <select
                className="form-select form-select-sm fw-semibold"
                style={{ width: 'auto', minWidth: '160px', fontSize: '0.8rem' }}
                value={queueStatusFilter}
                onChange={(e) => setQueueStatusFilter(e.target.value)}
                title="Filter Queue Status"
              >
                <option value="PENDING">Pending QC ({pendingDeposits.length})</option>
                <option value="WORKER RETURN">Worker Return ({workerReturnedList.length})</option>
              </select>
            </div>

            <div className="table-responsive rounded border">
              <table className="table table-custom table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Barcode</th>
                    <th>Worker</th>
                    <th>Rough Wt</th>
                    <th>Target Wt</th>
                    <th>Status</th>
                    <th className="text-end">{queueStatusFilter === 'WORKER RETURN' ? 'Remarks' : 'Inspect'}</th>
                  </tr>
                </thead>
                <tbody>
                  {queueDiamonds.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        {queueStatusFilter === 'WORKER RETURN'
                          ? 'No unworkable returned diamonds recorded.'
                          : 'No pending deposits in queue.'}
                      </td>
                    </tr>
                  ) : (
                    queueDiamonds.map((d) => (
                      <tr key={d.id}>
                        <td>
                          <span className="font-heading fw-bold text-navy">{d.barcode}</span>
                          {(d.serialNo || d.roughCutNo || d.shape || d.size) ? (
                            <div className="d-flex flex-wrap gap-1 mt-0.5">
                              {d.serialNo && (
                                <span
                                  className="badge font-mono rounded-pill px-1.5 py-0.5"
                                  style={{
                                    backgroundColor: '#FEF3C7',
                                    color: '#92400E',
                                    border: '1px solid #FDE68A',
                                    fontSize: '0.68rem',
                                    fontWeight: 600
                                  }}
                                >
                                  Sr: #{d.serialNo}
                                </span>
                              )}
                              {d.roughCutNo && (
                                <span className="badge bg-light text-secondary border font-mono small" style={{ fontSize: '0.68rem' }}>
                                  #{d.roughCutNo}
                                </span>
                              )}
                              {(d.shape || d.size) && (
                                <span className="badge bg-info bg-opacity-10 text-navy border font-mono" style={{ fontSize: '0.68rem' }}>
                                  {d.shape || d.size}
                                </span>
                              )}
                            </div>
                          ) : null}
                        </td>
                        <td className="small">{d.assignedWorkerName}</td>
                        <td className="fw-semibold font-mono">{d.weight} ct</td>
                        <td className="fw-semibold text-primary font-mono">{d.targetWeight ? `${d.targetWeight} ct` : '—'}</td>
                        <td>
                          <Badge status={d.status} />
                        </td>
                        <td className="text-end">
                          {d.status === 'WORKER RETURN' ? (
                            <span className="small text-muted text-truncate d-inline-block" style={{ maxWidth: '110px' }} title={d.remarks || 'Returned unworked'}>
                              {d.remarks || 'Returned'}
                            </span>
                          ) : (
                            <button
                              className="btn btn-sm btn-gold rounded-pill px-3"
                              onClick={() => {
                                setInputBarcode(d.barcode);
                                setScannedDiamond(d);
                                setShowReturnConfirm(false);
                                setReturnRemarks('');
                                populateInspectionWeights(d);
                              }}
                            >
                              Verify
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </PrivateLayout>
  );
};

export default DepositVerification;
