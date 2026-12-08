import React, { useState, useEffect, useCallback, useMemo } from 'react';
import PrivateLayout from '../../layouts/PrivateLayout';
import StatCard from '../../components/common/StatCard';
import Modal from '../../components/common/Modal';
import ConfirmModal from '../../components/common/ConfirmModal';
import { apiService } from '../../services/apiService';
import { useDiamonds } from '../../context/DiamondContext';
import {
  exportWorkerPaymentsExcel,
  printWorkerPaymentReceipt,
  printWorkerPaymentsReport
} from '../../services/exportService';
import {
  Wallet,
  Scale,
  IndianRupee,
  CheckCircle2,
  Users,
  Search,
  RefreshCw,
  FileSpreadsheet,
  Printer,
  History,
  CreditCard,
  Eye,
  ChevronLeft,
  ChevronRight,
  Gem,
  Plus
} from 'lucide-react';

const STANDARD_SHAPES = [
  'Round',
  'Princess',
  'Emerald',
  'Oval',
  'Marquise',
  'Pear',
  'Cushion',
  'Radiant',
  'Asscher',
  'Heart'
];

const WorkerPayments = () => {
  const { showToast } = useDiamonds();

  const [activeTab, setActiveTab] = useState('workers'); // 'workers' | 'history'
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    totalPendingWeight: 0,
    totalPayableAmount: 0,
    totalPaidAmount: 0,
    workersWithPending: 0,
    workers: []
  });
  const [historyList, setHistoryList] = useState([]);

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  // Make Payment Modal
  const [payTarget, setPayTarget] = useState(null);
  const [pendingDetails, setPendingDetails] = useState(null);
  const [loadingPending, setLoadingPending] = useState(false);
  const [payForm, setPayForm] = useState({
    paymentDate: new Date().toISOString().slice(0, 10),
    paymentMethod: 'Cash',
    transactionReference: '',
    remarks: ''
  });
  const [showConfirmPay, setShowConfirmPay] = useState(false);
  const [isPaying, setIsPaying] = useState(false);

  // Payment Receipt / Details Modal
  const [receiptModal, setReceiptModal] = useState(null);

  // Rate History Modal
  const [rateHistoryModal, setRateHistoryModal] = useState(null);

  // Shape-Wise Rates Modal
  const [shapeRatesModal, setShapeRatesModal] = useState(null);
  const [shapeRateRows, setShapeRateRows] = useState([]);
  const [customShapeName, setCustomShapeName] = useState('');
  const [savingShapeRates, setSavingShapeRates] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sumData, histData] = await Promise.all([
        apiService.getWorkerPaymentSummary(),
        apiService.getWorkerPaymentHistory()
      ]);
      if (sumData) setSummary(sumData);
      if (Array.isArray(histData)) setHistoryList(histData);
    } catch (err) {
      showToast(err.message || 'Failed to load worker payment data', 'danger');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchTerm, statusFilter, fromDate, toDate]);

  const handleOpenMakePayment = async (workerRow) => {
    setPayTarget(workerRow);
    setPendingDetails(null);
    setLoadingPending(true);
    setPayForm({
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: 'Cash',
      transactionReference: '',
      remarks: ''
    });
    try {
      const details = await apiService.getWorkerPendingDeposits(workerRow.workerId);
      setPendingDetails(details);
    } catch (err) {
      showToast(err.message || 'Failed to fetch pending deposits', 'danger');
      setPayTarget(null);
    } finally {
      setLoadingPending(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!payTarget || isPaying) return;
    setIsPaying(true);
    try {
      const res = await apiService.makeWorkerPayment({
        workerId: payTarget.workerId,
        paymentDate: payForm.paymentDate,
        paymentMethod: payForm.paymentMethod,
        transactionReference: payForm.transactionReference,
        remarks: payForm.remarks
      });
      setShowConfirmPay(false);
      setPayTarget(null);
      setPendingDetails(null);
      showToast(`Payment ${res.payment?.id || ''} settled for ${payTarget.workerName}!`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message || 'Failed to complete payment', 'danger');
      setShowConfirmPay(false);
    } finally {
      setIsPaying(false);
    }
  };

  const handleViewRateHistory = async (workerRow) => {
    try {
      const rates = await apiService.getWorkerRateHistory(workerRow.workerId);
      setRateHistoryModal({ worker: workerRow, rates: Array.isArray(rates) ? rates : [] });
    } catch (err) {
      showToast(err.message || 'Failed to load rate history', 'danger');
    }
  };

  const handleOpenShapeRates = async (workerRow) => {
    setShapeRatesModal(workerRow);
    setCustomShapeName('');
    try {
      const [existing, pendingData] = await Promise.all([
        apiService.getWorkerShapeRates(workerRow.workerId),
        apiService.getWorkerPendingDeposits(workerRow.workerId).catch(() => null)
      ]);
      const existingMap = new Map(
        (Array.isArray(existing) ? existing : []).map((r) => [
          String(r.shape || '').trim().toLowerCase(),
          r
        ])
      );
      const merged = STANDARD_SHAPES.map((shape) => {
        const hit = existingMap.get(shape.toLowerCase());
        return {
          shape,
          ratePerCarat: hit && Number(hit.ratePerCarat) > 0 ? String(hit.ratePerCarat) : ''
        };
      });
      // Append any custom shapes already saved for this worker
      (Array.isArray(existing) ? existing : []).forEach((r) => {
        const sName = String(r.shape || '').trim();
        if (sName && !merged.some((m) => m.shape.toLowerCase() === sName.toLowerCase())) {
          merged.push({
            shape: sName,
            ratePerCarat: Number(r.ratePerCarat) > 0 ? String(r.ratePerCarat) : ''
          });
        }
      });
      // Also include any shapes found on the worker's pending deposits
      (pendingData?.deposits || []).forEach((d) => {
        const sName = String(d.shape || '').trim();
        if (sName && !merged.some((m) => m.shape.toLowerCase() === sName.toLowerCase())) {
          merged.push({ shape: sName, ratePerCarat: '' });
        }
      });
      setShapeRateRows(merged);
    } catch (err) {
      showToast(err.message || 'Failed to load shape rates', 'danger');
      setShapeRateRows(STANDARD_SHAPES.map((shape) => ({ shape, ratePerCarat: '' })));
    }
  };

  const handleAddCustomShape = () => {
    const clean = customShapeName.trim();
    if (!clean) return;
    if (shapeRateRows.some((r) => r.shape.toLowerCase() === clean.toLowerCase())) {
      showToast(`Shape "${clean}" is already in the list.`, 'warning');
      return;
    }
    setShapeRateRows((prev) => [...prev, { shape: clean, ratePerCarat: '' }]);
    setCustomShapeName('');
  };

  const handleSaveShapeRates = async () => {
    if (!shapeRatesModal || savingShapeRates) return;
    setSavingShapeRates(true);
    try {
      const payload = shapeRateRows.map((r) => ({
        shape: r.shape,
        ratePerCarat: r.ratePerCarat === '' ? 0 : Number(r.ratePerCarat)
      }));
      const res = await apiService.saveWorkerShapeRates(shapeRatesModal.workerId, payload);
      showToast(
        `Shape-wise rates saved for ${shapeRatesModal.workerName}` +
        (res?.recalculatedUnpaidCount > 0 ? ` (${res.recalculatedUnpaidCount} unpaid deposits recalculated)` : ''),
        'success'
      );
      setShapeRatesModal(null);
      await loadAll();
    } catch (err) {
      showToast(err.message || 'Failed to save shape-wise rates', 'danger');
    } finally {
      setSavingShapeRates(false);
    }
  };

  // Filtered Worker Rows
  const filteredWorkers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (summary.workers || []).filter((w) => {
      if (statusFilter && w.paymentStatus !== statusFilter) return false;
      if (q) {
        const matchName = String(w.workerName || '').toLowerCase().includes(q);
        const matchEmp = String(w.employeeId || '').toLowerCase().includes(q);
        const matchDept = String(w.department || '').toLowerCase().includes(q);
        if (!matchName && !matchEmp && !matchDept) return false;
      }
      return true;
    });
  }, [summary.workers, searchTerm, statusFilter]);

  // Filtered Payment History Rows
  const filteredHistory = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (historyList || []).filter((p) => {
      if (statusFilter && statusFilter !== 'PENDING' && p.paymentStatus !== statusFilter) return false;
      if (fromDate && p.paymentDate < fromDate) return false;
      if (toDate && p.paymentDate > toDate) return false;
      if (q) {
        const matchId = String(p.id || '').toLowerCase().includes(q);
        const matchWorker = String(p.workerName || '').toLowerCase().includes(q);
        const matchRef = String(p.transactionReference || '').toLowerCase().includes(q);
        const matchMethod = String(p.paymentMethod || '').toLowerCase().includes(q);
        if (!matchId && !matchWorker && !matchRef && !matchMethod) return false;
      }
      return true;
    });
  }, [historyList, searchTerm, statusFilter, fromDate, toDate]);

  const activeList = activeTab === 'workers' ? filteredWorkers : filteredHistory;
  const totalPages = Math.max(1, Math.ceil(activeList.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedList = activeList.slice((safePage - 1) * pageSize, safePage * pageSize);

  const fmtMoney = (val) => `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const fmtWeight = (val) => `${Number(val || 0).toFixed(4)} ct`;

  return (
    <PrivateLayout title="Worker Payment Management">
      {/* Top Action Bar */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="font-heading fw-bold text-navy mb-1" style={{ color: '#0A192F' }}>
            Worker Payment Ledger
          </h4>
          <p className="text-muted small mb-0">
            Earnings calculated strictly from eligible completed deposited diamond weights (excludes Rework &amp; Worker Return).
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1" onClick={loadAll} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh
          </button>
          <button
            className="btn btn-success btn-sm d-flex align-items-center gap-1"
            onClick={() => exportWorkerPaymentsExcel(filteredHistory, summary)}
          >
            <FileSpreadsheet size={15} /> Excel Report
          </button>
          <button
            className="btn btn-navy btn-sm d-flex align-items-center gap-1"
            style={{ backgroundColor: '#0A192F', color: '#fff' }}
            onClick={() => printWorkerPaymentsReport(filteredHistory, summary)}
          >
            <Printer size={15} /> Print / PDF
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Pending Deposited Wt"
            value={fmtWeight(summary.totalPendingWeight)}
            icon={Scale}
            colorType="pending"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Total Payable Amount"
            value={fmtMoney(summary.totalPayableAmount)}
            icon={IndianRupee}
            colorType="production"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Total Paid Amount"
            value={fmtMoney(summary.totalPaidAmount)}
            icon={CheckCircle2}
            colorType="completed"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Workers Pending Pay"
            value={summary.workersWithPending || 0}
            icon={Users}
            colorType="total"
          />
        </div>
      </div>

      {/* Section Tabs + Filters */}
      <div className="card card-custom p-3 mb-4 shadow-sm">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
          <div className="btn-group">
            <button
              className={`btn btn-sm fw-semibold ${activeTab === 'workers' ? 'btn-navy text-white' : 'btn-outline-secondary'}`}
              style={activeTab === 'workers' ? { backgroundColor: '#0A192F' } : {}}
              onClick={() => setActiveTab('workers')}
            >
              <Wallet size={14} className="me-1" /> Worker Balances ({filteredWorkers.length})
            </button>
            <button
              className={`btn btn-sm fw-semibold ${activeTab === 'history' ? 'btn-navy text-white' : 'btn-outline-secondary'}`}
              style={activeTab === 'history' ? { backgroundColor: '#0A192F' } : {}}
              onClick={() => setActiveTab('history')}
            >
              <History size={14} className="me-1" /> Payment History ({filteredHistory.length})
            </button>
          </div>
        </div>

        <div className="row g-2 align-items-end">
          <div className="col-md-4">
            <label className="form-label small text-muted mb-1">Search Worker / Payment ID / Ref</label>
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-light"><Search size={14} /></span>
              <input
                type="text"
                className="form-control"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="col-md-2">
            <label className="form-label small text-muted mb-1">Payment Status</label>
            <select
              className="form-select form-select-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="PAID">PAID</option>
              {activeTab === 'workers' && <option value="NO DEPOSITS">NO DEPOSITS</option>}
            </select>
          </div>

          {activeTab === 'history' && (
            <>
              <div className="col-md-2">
                <label className="form-label small text-muted mb-1">From Date</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>
              <div className="col-md-2">
                <label className="form-label small text-muted mb-1">To Date</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>
            </>
          )}

          {(searchTerm || statusFilter || fromDate || toDate) && (
            <div className="col-md-2">
              <button
                className="btn btn-outline-secondary btn-sm w-100"
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('');
                  setFromDate('');
                  setToDate('');
                }}
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Data Table */}
      <div className="card card-custom p-3 shadow-sm">
        {loading ? (
          <div className="text-center py-5 text-muted">Loading worker payment records...</div>
        ) : activeTab === 'workers' ? (
          <div className="table-responsive">
            <table className="table table-custom table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Worker Name</th>
                  <th>Rate / Carat</th>
                  <th className="text-end">Pending Deposited Wt</th>
                  <th className="text-end">Payable Amount</th>
                  <th>Last Payment Date</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedList.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-4 text-muted">No matching workers found.</td>
                  </tr>
                ) : (
                  paginatedList.map((w) => (
                    <tr key={w.workerId}>
                      <td>
                        <div className="fw-bold text-navy">{w.workerName}</div>
                        <small className="text-muted">{w.employeeId} • {w.department}</small>
                      </td>
                      <td>
                        {Array.isArray(w.shapeRates) && w.shapeRates.length > 0 ? (
                          <div className="d-flex flex-wrap gap-1">
                            {w.shapeRates.slice(0, 3).map((sr) => (
                              <span key={sr.id || sr.shape} className="badge bg-light text-navy border font-mono">
                                {sr.shape}: {fmtMoney(sr.ratePerCarat)}/ct
                              </span>
                            ))}
                            {w.shapeRates.length > 3 && (
                              <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25">
                                +{w.shapeRates.length - 3} more
                              </span>
                            )}
                          </div>
                        ) : Number(w.paymentRate || 0) > 0 ? (
                          <div className="font-mono fw-semibold">{fmtMoney(w.paymentRate)}/ct</div>
                        ) : (
                          <span className="text-muted small">Not set</span>
                        )}
                      </td>
                      <td className="text-end font-mono">
                        <strong>{fmtWeight(w.pendingWeight)}</strong>
                        <div className="small text-muted">{w.pendingDepositsCount} deposits</div>
                      </td>
                      <td className="text-end font-mono fw-bold text-primary">
                        {fmtMoney(w.payableAmount)}
                      </td>
                      <td className="small text-muted">
                        {w.lastPaymentDate ? `${w.lastPaymentDate} (Cycle #${w.lastPaymentCycle})` : 'No payments yet'}
                      </td>
                      <td>
                        <span className={`badge ${w.paymentStatus === 'PENDING'
                          ? 'bg-warning text-dark'
                          : w.paymentStatus === 'PAID'
                            ? 'bg-success'
                            : 'bg-light text-secondary border'
                          }`}>
                          {w.paymentStatus}
                        </span>
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-2">
                          <button
                            className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                            title="Manage Shape-Wise Rates"
                            onClick={() => handleOpenShapeRates(w)}
                          >
                            <Gem size={14} /> Shape Rates
                          </button>
                          <button
                            className="btn btn-sm btn-outline-secondary"
                            title="Rate History"
                            onClick={() => handleViewRateHistory(w)}
                          >
                            <History size={14} />
                          </button>
                          <button
                            className="btn btn-sm btn-gold fw-bold d-inline-flex align-items-center gap-1"
                            disabled={Number(w.pendingWeight || 0) <= 0}
                            onClick={() => handleOpenMakePayment(w)}
                          >
                            <CreditCard size={14} /> Make Payment
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-custom table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Worker</th>
                  <th>Cycle</th>
                  <th className="text-end">Settled Wt</th>
                  <th>Applied Rates</th>
                  <th className="text-end">Total Paid</th>
                  <th>Date &amp; Method</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedList.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="text-center py-4 text-muted">No payment history found.</td>
                  </tr>
                ) : (
                  paginatedList.map((p) => (
                    <tr key={p.id}>
                      <td className="font-mono small fw-bold text-navy">{p.id}</td>
                      <td>
                        <div className="fw-semibold">{p.workerName}</div>
                        <small className="text-muted">{p.totalDepositsCount} deposits</small>
                      </td>
                      <td><span className="badge bg-light text-dark border">#{p.paymentCycle}</span></td>
                      <td className="text-end font-mono fw-semibold">{fmtWeight(p.totalSettledWeight)}</td>
                      <td className="small font-mono">{p.appliedRatesSummary || '-'}</td>
                      <td className="text-end font-mono fw-bold text-success">{fmtMoney(p.totalPaidAmount)}</td>
                      <td className="small">
                        <div>{p.paymentDate}</div>
                        <div className="text-muted">{p.paymentMethod}{p.transactionReference ? ` • ${p.transactionReference}` : ''}</div>
                      </td>
                      <td><span className="badge bg-success">{p.paymentStatus}</span></td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            title="View Details"
                            onClick={() => setReceiptModal(p)}
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            className="btn btn-sm btn-outline-dark d-inline-flex align-items-center gap-1"
                            title="Download Official Salary Slip"
                            onClick={() => {
                              const wInfo = (summary.workers || []).find((w) => w.workerId === p.workerId);
                              printWorkerPaymentReceipt(p, p.deposits || [], wInfo);
                            }}
                          >
                            <Printer size={14} /> Salary Slip
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="d-flex justify-content-between align-items-center mt-3 pt-2 border-top">
            <small className="text-muted">Page {safePage} of {totalPages}</small>
            <div className="btn-group btn-group-sm">
              <button className="btn btn-outline-secondary" disabled={safePage <= 1} onClick={() => setCurrentPage(safePage - 1)}>
                <ChevronLeft size={14} />
              </button>
              <button className="btn btn-outline-secondary" disabled={safePage >= totalPages} onClick={() => setCurrentPage(safePage + 1)}>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Make Payment Modal */}
      <Modal
        isOpen={!!payTarget}
        onClose={() => !isPaying && setPayTarget(null)}
        title={`Make Payment — ${payTarget?.workerName || ''}`}
        size="lg"
      >
        {loadingPending ? (
          <div className="text-center py-4 text-muted">Loading pending deposited diamonds...</div>
        ) : pendingDetails && (
          <div>
            <div className="row g-3 mb-3">
              <div className="col-md-4">
                <div className="p-3 bg-light rounded border">
                  <small className="text-muted d-block">Payment Cycle</small>
                  <strong className="fs-5 text-navy">Cycle #{pendingDetails.nextCycle}</strong>
                </div>
              </div>
              <div className="col-md-4">
                <div className="p-3 bg-light rounded border">
                  <small className="text-muted d-block">Total Pending Deposited Wt</small>
                  <strong className="fs-5 text-primary">{fmtWeight(pendingDetails.totalPendingWeight)}</strong>
                </div>
              </div>
              <div className="col-md-4">
                <div className="p-3 bg-success bg-opacity-10 rounded border border-success">
                  <small className="text-success d-block fw-semibold">Total Payable Amount</small>
                  <strong className="fs-5 text-success">{fmtMoney(pendingDetails.totalPayableAmount)}</strong>
                </div>
              </div>
            </div>

            {Number(pendingDetails.totalPayableAmount || 0) <= 0 && (
              <div className="alert alert-warning small">
                Payable amount is ₹0.00 because the worker&apos;s payment rate was ₹0.00/ct at deposit time. Update the worker&apos;s rate in Workers Management first.
              </div>
            )}

            <div className="table-responsive mb-3" style={{ maxHeight: '220px', overflowY: 'auto' }}>
              <table className="table table-sm table-bordered align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Barcode</th>
                    <th>Shape</th>
                    <th>Deposited Date</th>
                    <th className="text-end">Deposited Wt</th>
                    <th className="text-end">Applied Rate</th>
                    <th className="text-end">Earning</th>
                  </tr>
                </thead>
                <tbody>
                  {(pendingDetails.deposits || []).map((d) => (
                    <tr key={d.id}>
                      <td className="font-mono fw-bold">{d.barcode}</td>
                      <td>
                        <span className="badge bg-light text-dark border">{d.shape || '-'}</span>
                      </td>
                      <td className="small">{d.depositedDate}</td>
                      <td className="text-end font-mono">{fmtWeight(d.depositedWeight)}</td>
                      <td className="text-end font-mono">{fmtMoney(d.appliedRate)}/ct</td>
                      <td className="text-end font-mono fw-bold">{fmtMoney(d.earningAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Payment Date <span className="text-danger">*</span></label>
                <input
                  type="date"
                  className="form-control"
                  value={payForm.paymentDate}
                  onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Payment Method <span className="text-danger">*</span></label>
                <select
                  className="form-select"
                  value={payForm.paymentMethod}
                  onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}
                >
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Transaction Reference</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="UTR / Cheque / Receipt #"
                  value={payForm.transactionReference}
                  onChange={(e) => setPayForm({ ...payForm, transactionReference: e.target.value })}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Remarks</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Optional payment note"
                  value={payForm.remarks}
                  onChange={(e) => setPayForm({ ...payForm, remarks: e.target.value })}
                />
              </div>
            </div>

            <div className="d-flex justify-content-end gap-2 mt-4">
              <button type="button" className="btn btn-light border px-4" onClick={() => setPayTarget(null)}>Cancel</button>
              <button
                type="button"
                className="btn btn-gold px-4 fw-bold"
                disabled={Number(pendingDetails.totalPayableAmount || 0) <= 0 || !payForm.paymentDate}
                onClick={() => setShowConfirmPay(true)}
              >
                Complete Payment ({fmtMoney(pendingDetails.totalPayableAmount)})
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm Settlement Modal */}
      {showConfirmPay && pendingDetails && (
        <ConfirmModal
          isOpen={showConfirmPay}
          onClose={() => !isPaying && setShowConfirmPay(false)}
          onConfirm={handleConfirmPayment}
          isLoading={isPaying}
          title="Confirm Worker Payment Settlement"
          message={`Settle ${pendingDetails.pendingDepositsCount} deposited diamonds (${fmtWeight(pendingDetails.totalPendingWeight)}) for ${payTarget?.workerName} and pay ${fmtMoney(pendingDetails.totalPayableAmount)} via ${payForm.paymentMethod}? This will mark the payment as PAID and reset pending balance to 0.0000 ct.`}
          confirmText="Confirm & Mark Paid"
          cancelText="Cancel"
          confirmVariant="success"
        />
      )}

      {/* Payment Receipt / Details Modal */}
      <Modal
        isOpen={!!receiptModal}
        onClose={() => setReceiptModal(null)}
        title={`Payment Receipt — ${receiptModal?.id || ''}`}
        size="lg"
      >
        {receiptModal && (
          <div>
            <div className="row g-2 mb-3 small bg-light p-3 rounded border">
              <div className="col-md-6"><strong>Worker:</strong> {receiptModal.workerName}</div>
              <div className="col-md-6"><strong>Cycle:</strong> #{receiptModal.paymentCycle} ({receiptModal.paymentStatus})</div>
              <div className="col-md-6"><strong>Payment Date:</strong> {receiptModal.paymentDate}</div>
              <div className="col-md-6"><strong>Method:</strong> {receiptModal.paymentMethod}</div>
              <div className="col-md-6"><strong>Transaction Ref:</strong> {receiptModal.transactionReference || '-'}</div>
              <div className="col-md-6"><strong>Applied Rates:</strong> {receiptModal.appliedRatesSummary || '-'}</div>
              <div className="col-12"><strong>Remarks:</strong> {receiptModal.remarks || '-'}</div>
            </div>
            <div className="table-responsive mb-3" style={{ maxHeight: '260px', overflowY: 'auto' }}>
              <table className="table table-sm table-bordered mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Barcode</th>
                    <th>Shape</th>
                    <th>Deposited Date</th>
                    <th className="text-end">Deposited Wt</th>
                    <th className="text-end">Applied Rate</th>
                    <th className="text-end">Earning</th>
                  </tr>
                </thead>
                <tbody>
                  {(receiptModal.deposits || []).map((d) => (
                    <tr key={d.id}>
                      <td className="font-mono fw-bold">{d.barcode}</td>
                      <td>
                        <span className="badge bg-light text-dark border">{d.shape || '-'}</span>
                      </td>
                      <td>{d.depositedDate}</td>
                      <td className="text-end font-mono">{fmtWeight(d.depositedWeight)}</td>
                      <td className="text-end font-mono">{fmtMoney(d.appliedRate)}/ct</td>
                      <td className="text-end font-mono fw-bold">{fmtMoney(d.earningAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <strong>Total Settled:</strong> {fmtWeight(receiptModal.totalSettledWeight)} •{' '}
                <strong className="text-success">{fmtMoney(receiptModal.totalPaidAmount)}</strong>
              </div>
              <button
                className="btn btn-navy btn-sm text-white"
                style={{ backgroundColor: '#0A192F' }}
                onClick={() => {
                  const wInfo = (summary.workers || []).find((w) => w.workerId === receiptModal.workerId);
                  printWorkerPaymentReceipt(receiptModal, receiptModal.deposits || [], wInfo);
                }}
              >
                <Printer size={14} className="me-1" /> Download Official Salary Slip
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Rate History Modal */}
      <Modal
        isOpen={!!rateHistoryModal}
        onClose={() => setRateHistoryModal(null)}
        title={`Rate History — ${rateHistoryModal?.worker?.workerName || ''}`}
      >
        {rateHistoryModal && (
          <div className="table-responsive">
            <table className="table table-sm table-bordered mb-0">
              <thead className="table-light">
                <tr>
                  <th>Rate / Carat</th>
                  <th>Updated By</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {rateHistoryModal.rates.length === 0 ? (
                  <tr><td colSpan="3" className="text-center text-muted py-3">No rate history recorded yet.</td></tr>
                ) : (
                  rateHistoryModal.rates.map((r) => (
                    <tr key={r.id}>
                      <td className="font-mono fw-bold">{fmtMoney(r.ratePerCarat)}/ct</td>
                      <td className="small">{r.updatedBy || '-'}</td>
                      <td className="small text-muted">{r.remarks || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      {/* Shape-Wise Payment Rates Modal */}
      <Modal
        isOpen={!!shapeRatesModal}
        onClose={() => !savingShapeRates && setShapeRatesModal(null)}
        title={`Shape-Wise Rates — ${shapeRatesModal?.workerName || ''}`}
        size="md"
      >
        {shapeRatesModal && (
          <div>
            <div className="alert alert-info small py-2 px-3 mb-3">
              Set shape-specific per-carat rates (₹/ct) for <strong>{shapeRatesModal.workerName}</strong>.
              Leave blank or <code>0</code> to clear a shape rate. Saving recalculates pending unpaid deposits without changing already-paid history.
            </div>

            <div className="table-responsive mb-3" style={{ maxHeight: '320px', overflowY: 'auto' }}>
              <table className="table table-sm table-bordered align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Diamond Shape</th>
                    <th style={{ width: '180px' }}>Rate (₹ / ct)</th>
                  </tr>
                </thead>
                <tbody>
                  {shapeRateRows.map((row, idx) => (
                    <tr key={row.shape}>
                      <td className="fw-semibold">{row.shape}</td>
                      <td>
                        <div className="input-group input-group-sm">
                          <span className="input-group-text">₹</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className="form-control font-mono"
                            placeholder="0.00"
                            value={row.ratePerCarat}
                            onChange={(e) => {
                              const val = e.target.value;
                              setShapeRateRows((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, ratePerCarat: val } : r))
                              );
                            }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="input-group input-group-sm mb-3">
              <input
                type="text"
                className="form-control"
                placeholder="Add custom shape (e.g. Marquise Cut)"
                value={customShapeName}
                onChange={(e) => setCustomShapeName(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-1"
                onClick={handleAddCustomShape}
              >
                <Plus size={14} /> Add Shape
              </button>
            </div>

            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-light border"
                disabled={savingShapeRates}
                onClick={() => setShapeRatesModal(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-navy text-white fw-bold"
                style={{ backgroundColor: '#0A192F' }}
                disabled={savingShapeRates}
                onClick={handleSaveShapeRates}
              >
                {savingShapeRates ? 'Saving...' : 'Save Shape Rates'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </PrivateLayout>
  );
};

export default WorkerPayments;
