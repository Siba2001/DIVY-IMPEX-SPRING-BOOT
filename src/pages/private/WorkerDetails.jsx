import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PrivateLayout from '../../layouts/PrivateLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import DiamondTimelineModal from '../../components/timeline/DiamondTimelineModal';
import ConfirmModal from '../../components/common/ConfirmModal';
import { useDiamonds } from '../../context/DiamondContext';
import {
  ArrowLeft,
  HardHat,
  Gem,
  CheckCircle2,
  Clock,
  Activity,
  Eye,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Calendar,
  Building2,
  Scale,
  ArrowRight
} from 'lucide-react';

const WorkerDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { workers, diamonds, updateWorker, deleteWorker } = useDiamonds();

  const [selectedDiamond, setSelectedDiamond] = useState(null);
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // Tabs & Date-Wise / Company-Wise Filtering state
  const [activeSection, setActiveSection] = useState('summary'); // 'summary' | 'history'
  const [selectedSummaryDate, setSelectedSummaryDate] = useState('');
  const [summaryFromDate, setSummaryFromDate] = useState('');
  const [summaryToDate, setSummaryToDate] = useState('');
  const [historyDateFilter, setHistoryDateFilter] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');

  // Pagination & Filtering state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const worker = workers.find((w) => w.id === id);

  if (!worker) {
    return (
      <PrivateLayout title="Worker Not Found">
        <div className="text-center py-5">
          <h5>Worker record not found.</h5>
          <button className="btn btn-navy mt-3" onClick={() => navigate('/workers')}>
            Back to Workers Roster
          </button>
        </div>
      </PrivateLayout>
    );
  }

  const workerDiamonds = useMemo(() => {
    return diamonds.filter((d) => d.assignedWorkerId === worker.id);
  }, [diamonds, worker.id]);

  const totalAssigned = workerDiamonds.filter((d) => d.status !== 'WORKER RETURN').length;
  const inProgress = workerDiamonds.filter((d) => ['IN PROGRESS', 'WORK COMPLETED'].includes(d.status)).length;
  const completed = workerDiamonds.filter((d) => ['COMPLETED', 'VERIFIED', 'DEPOSITED', 'RETURNED'].includes(d.status)).length;
  const pending = workerDiamonds.filter((d) => ['ASSIGNED', 'REWORK'].includes(d.status)).length;

  // Company-wise breakdown for clickable pills & dropdown
  const companyBreakdown = useMemo(() => {
    const map = {};
    workerDiamonds.forEach((d) => {
      const cId = d.companyId || d.companyCode || d.companyName || 'unknown';
      if (!map[cId]) {
        map[cId] = {
          id: cId,
          name: d.companyName || 'Unknown Company',
          code: d.companyCode || '',
          count: 0,
          weight: 0
        };
      }
      map[cId].count += 1;
      if (d.status !== 'WORKER RETURN') {
        map[cId].weight += parseFloat(d.weight) || 0;
      }
    });
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [workerDiamonds]);

  // Date-wise production & weight summary
  const dateWiseSummary = useMemo(() => {
    const map = {};
    workerDiamonds.forEach((d) => {
      const dateKey = d.assignedDate || d.receivedDate || 'Unknown';
      if (summaryFromDate && dateKey !== 'Unknown' && dateKey < summaryFromDate) return;
      if (summaryToDate && dateKey !== 'Unknown' && dateKey > summaryToDate) return;

      if (!map[dateKey]) {
        map[dateKey] = {
          date: dateKey,
          total: 0,
          roughWeight: 0,
          inProgress: 0,
          completed: 0,
          completedWeight: 0,
          pending: 0,
          workerReturn: 0
        };
      }
      const row = map[dateKey];
      row.total += 1;
      const wt = parseFloat(d.weight) || 0;
      if (d.status === 'WORKER RETURN') {
        row.workerReturn += 1;
      } else {
        row.roughWeight += wt;
        if (['COMPLETED', 'VERIFIED', 'DEPOSITED', 'RETURNED'].includes(d.status)) {
          row.completed += 1;
          row.completedWeight += wt;
        } else if (['IN PROGRESS', 'WORK COMPLETED'].includes(d.status)) {
          row.inProgress += 1;
        } else if (['ASSIGNED', 'REWORK'].includes(d.status)) {
          row.pending += 1;
        }
      }
    });
    return Object.values(map).sort((a, b) => b.date.localeCompare(a.date));
  }, [workerDiamonds, summaryFromDate, summaryToDate]);

  const activeSnapshotDate = selectedSummaryDate || (dateWiseSummary[0]?.date && dateWiseSummary[0].date !== 'Unknown' ? dateWiseSummary[0].date : '');
  const selectedDateSnapshot = useMemo(() => {
    if (!activeSnapshotDate) return null;
    const hit = dateWiseSummary.find((r) => r.date === activeSnapshotDate);
    if (hit) return hit;
    return {
      date: activeSnapshotDate,
      total: 0,
      roughWeight: 0,
      inProgress: 0,
      completed: 0,
      completedWeight: 0,
      pending: 0,
      workerReturn: 0
    };
  }, [activeSnapshotDate, dateWiseSummary]);

  // Filter diamonds based on search, status, company, and date
  const filteredDiamonds = useMemo(() => {
    return workerDiamonds.filter((d) => {
      const cKey = d.companyId || d.companyCode || d.companyName || 'unknown';
      const dDate = d.assignedDate || d.receivedDate || '';
      if (companyFilter && cKey !== companyFilter) return false;
      if (historyDateFilter && dDate !== historyDateFilter) return false;
      if (statusFilter && d.status !== statusFilter) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase().trim();
        const matchBarcode = String(d.barcode || '').toLowerCase().includes(q);
        const matchComp = String(d.companyName || '').toLowerCase().includes(q);
        const matchCode = String(d.companyCode || '').toLowerCase().includes(q);
        const matchShape = String(d.shape || d.size || '').toLowerCase().includes(q);
        if (!matchBarcode && !matchComp && !matchCode && !matchShape) return false;
      }
      return true;
    });
  }, [workerDiamonds, companyFilter, historyDateFilter, searchTerm, statusFilter]);

  // Summary metrics for currently filtered assignment history
  const historyFilterStats = useMemo(() => {
    let totalWt = 0;
    let completedCount = 0;
    let completedWt = 0;
    let pendingCount = 0;
    let pendingWt = 0;

    filteredDiamonds.forEach((d) => {
      if (d.status === 'WORKER RETURN') return;
      const wt = parseFloat(d.weight) || 0;
      totalWt += wt;
      if (['COMPLETED', 'VERIFIED', 'DEPOSITED', 'RETURNED'].includes(d.status)) {
        completedCount += 1;
        completedWt += wt;
      } else {
        pendingCount += 1;
        pendingWt += wt;
      }
    });

    return {
      totalCount: filteredDiamonds.length,
      totalWt,
      completedCount,
      completedWt,
      pendingCount,
      pendingWt
    };
  }, [filteredDiamonds]);

  // Calculate pagination boundaries
  const totalCount = filteredDiamonds.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalCount);
  const paginatedDiamonds = filteredDiamonds.slice(startIndex, endIndex);

  const handleOpenTimeline = (diamond) => {
    setSelectedDiamond(diamond);
    setIsTimelineOpen(true);
  };

  const confirmDeleteWorker = async () => {
    setIsDeleting(true);
    setDeleteError('');
    try {
      await deleteWorker(worker.id);
      setShowDeleteModal(false);
      navigate('/workers');
    } catch (err) {
      setDeleteError(err?.message || 'Failed to delete worker.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeactivateWorker = async () => {
    setIsDeleting(true);
    setDeleteError('');
    try {
      await updateWorker(worker.id, { ...worker, status: 'INACTIVE' });
      setShowDeleteModal(false);
    } catch (err) {
      setDeleteError(err?.message || 'Failed to mark worker as inactive.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <PrivateLayout title={`Artisan Profile - ${worker.name}`}>
      {/* Header Info */}
      <div className="card card-custom p-4 mb-4 shadow-sm">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3">
          <div className="d-flex align-items-center">
            <button className="btn btn-light border rounded-circle p-2 me-3" onClick={() => navigate('/workers')}>
              <ArrowLeft size={18} />
            </button>
            <div className="avatar bg-navy text-warning rounded-circle me-3 fw-bold fs-4 d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px', backgroundColor: '#0A192F' }}>
              <HardHat size={24} />
            </div>
            <div>
              <div className="d-flex align-items-center gap-2">
                <h4 className="font-heading fw-bold text-navy mb-0" style={{ color: '#0A192F' }}>
                  {worker.name}
                </h4>
                <span className="badge bg-light text-navy border font-mono">{worker.employeeId}</span>
                <span className="badge bg-success-subtle text-success border border-success-subtle ms-1">{worker.status}</span>
              </div>
              <p className="text-muted small mb-0 mt-1">
                Department: <strong>{worker.department}</strong> | Phone: {worker.phone}
              </p>
            </div>
          </div>
          <button
            className="btn btn-outline-danger rounded-pill px-3 py-1.5 font-heading fw-semibold text-nowrap d-inline-flex align-items-center align-self-start align-self-sm-center"
            onClick={() => setShowDeleteModal(true)}
            title="Delete Worker"
          >
            <Trash2 size={15} className="me-1.5" /> Delete Artisan
          </button>
        </div>
      </div>

      {/* Stats KPI */}
      <div className="row g-3 mb-4">
        <div className="col-md-3">
          <StatCard title="Total Assigned" value={totalAssigned} icon={Gem} colorType="total" />
        </div>
        <div className="col-md-3">
          <StatCard title="In Progress" value={inProgress} icon={Activity} colorType="production" />
        </div>
        <div className="col-md-3">
          <StatCard title="Completed" value={completed} icon={CheckCircle2} colorType="completed" />
        </div>
        <div className="col-md-3">
          <StatCard title="Pending Deposit" value={pending} icon={Clock} colorType="pending" />
        </div>
      </div>

      {/* Section Switcher Tabs */}
      <div className="card card-custom p-2.5 p-sm-3 mb-3 shadow-sm">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <button
            type="button"
            className={`btn rounded-pill px-3.5 py-2 font-heading fw-bold d-inline-flex align-items-center transition-all ${
              activeSection === 'summary'
                ? 'btn-navy text-white shadow-sm'
                : 'btn-outline-secondary border text-secondary bg-white'
            }`}
            style={{
              backgroundColor: activeSection === 'summary' ? '#0A192F' : '#FFFFFF',
              borderColor: activeSection === 'summary' ? '#0A192F' : '#E2E8F0',
              fontSize: '0.85rem'
            }}
            onClick={() => setActiveSection('summary')}
          >
            <Calendar size={15} className={`me-2 ${activeSection === 'summary' ? 'text-warning' : 'text-muted'}`} />
            <span>Date-Wise Worker Production &amp; Weight Summary</span>
            <span
              className={`badge rounded-pill ms-2 font-mono ${
                activeSection === 'summary' ? 'bg-warning text-dark' : 'bg-light text-secondary border'
              }`}
              style={{ fontSize: '0.75rem', fontWeight: 700 }}
            >
              {dateWiseSummary.length}
            </span>
          </button>

          <button
            type="button"
            className={`btn rounded-pill px-3.5 py-2 font-heading fw-bold d-inline-flex align-items-center transition-all ${
              activeSection === 'history'
                ? 'btn-navy text-white shadow-sm'
                : 'btn-outline-secondary border text-secondary bg-white'
            }`}
            style={{
              backgroundColor: activeSection === 'history' ? '#0A192F' : '#FFFFFF',
              borderColor: activeSection === 'history' ? '#0A192F' : '#E2E8F0',
              fontSize: '0.85rem'
            }}
            onClick={() => setActiveSection('history')}
          >
            <Gem size={15} className={`me-2 ${activeSection === 'history' ? 'text-warning' : 'text-muted'}`} />
            <span>Diamond Work Assignment History</span>
            <span
              className={`badge rounded-pill ms-2 font-mono ${
                activeSection === 'history' ? 'bg-warning text-dark' : 'bg-light text-secondary border'
              }`}
              style={{ fontSize: '0.75rem', fontWeight: 700 }}
            >
              {workerDiamonds.length}
            </span>
          </button>
        </div>
      </div>

      {/* Tab 1: Date-Wise Worker Production & Weight Summary */}
      {activeSection === 'summary' && (
        <div className="card card-custom p-3 p-md-4 mb-4 shadow-sm">
          <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3 pb-3 border-bottom">
            <h6 className="font-heading fw-bold text-navy mb-0 d-flex align-items-center" style={{ color: '#0A192F' }}>
              <Calendar size={18} className="me-2 text-warning" /> Date-Wise Worker Production &amp; Weight Summary
            </h6>

            {/* Date-Wise Filter */}
            <div className="d-flex flex-wrap align-items-center gap-2">
              <div className="d-flex align-items-center gap-1.5">
                <label className="small text-muted fw-semibold mb-0">Inspect Date:</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  style={{ width: 'auto', fontSize: '0.82rem' }}
                  value={selectedSummaryDate}
                  onChange={(e) => setSelectedSummaryDate(e.target.value)}
                />
              </div>
              <div className="d-flex align-items-center gap-1.5">
                <label className="small text-muted fw-semibold mb-0">From:</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  style={{ width: 'auto', fontSize: '0.82rem' }}
                  value={summaryFromDate}
                  onChange={(e) => setSummaryFromDate(e.target.value)}
                />
              </div>
              <div className="d-flex align-items-center gap-1.5">
                <label className="small text-muted fw-semibold mb-0">To:</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  style={{ width: 'auto', fontSize: '0.82rem' }}
                  value={summaryToDate}
                  onChange={(e) => setSummaryToDate(e.target.value)}
                />
              </div>
              {(selectedSummaryDate || summaryFromDate || summaryToDate) && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1"
                  style={{ fontSize: '0.78rem' }}
                  onClick={() => {
                    setSelectedSummaryDate('');
                    setSummaryFromDate('');
                    setSummaryToDate('');
                  }}
                >
                  Reset Dates
                </button>
              )}
            </div>
          </div>

          {/* Selected Date Snapshot */}
          {selectedDateSnapshot && (
            <div className="p-3 rounded-3 border bg-light mb-3 d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <span className="badge bg-navy text-warning font-mono" style={{ backgroundColor: '#0A192F' }}>
                    Selected Date Snapshot
                  </span>
                  <strong className="font-mono text-navy">{selectedDateSnapshot.date}</strong>
                </div>
                <div className="d-flex flex-wrap gap-2 small">
                  <span className="badge bg-white text-dark border font-mono">
                    Total Stones: <strong>{selectedDateSnapshot.total}</strong>
                  </span>
                  <span className="badge bg-white text-primary border font-mono">
                    Rough Wt: <strong>{selectedDateSnapshot.roughWeight.toFixed(3)} ct</strong>
                  </span>
                  <span className="badge bg-success-subtle text-success border border-success-subtle font-mono">
                    Completed: <strong>{selectedDateSnapshot.completed}</strong> ({selectedDateSnapshot.completedWeight.toFixed(3)} ct)
                  </span>
                  <span className="badge bg-warning-subtle text-dark border border-warning-subtle font-mono">
                    In Progress / Pending: <strong>{selectedDateSnapshot.inProgress + selectedDateSnapshot.pending}</strong>
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-navy text-white rounded-pill px-3 py-1.5 font-heading fw-semibold d-inline-flex align-items-center gap-1.5 flex-shrink-0"
                style={{ backgroundColor: '#0A192F' }}
                onClick={() => {
                  setHistoryDateFilter(selectedDateSnapshot.date);
                  setActiveSection('history');
                  setCurrentPage(1);
                }}
              >
                <span>View Stones in History</span>
                <ArrowRight size={14} className="text-warning" />
              </button>
            </div>
          )}

          {/* Date-Wise Production Table */}
          <div className="table-responsive">
            <table className="table table-custom table-sticky-first table-hover text-center align-middle mb-0">
              <thead>
                <tr>
                  <th className="text-start text-nowrap">DATE</th>
                  <th className="text-nowrap text-center">TOTAL STONES</th>
                  <th className="text-nowrap text-center">ROUGH WT (CT)</th>
                  <th className="text-nowrap text-center">IN PROGRESS</th>
                  <th className="text-nowrap text-center">COMPLETED</th>
                  <th className="text-nowrap text-center">COMPLETED WT (CT)</th>
                  <th className="text-nowrap text-center">PENDING / REWORK</th>
                  <th className="text-nowrap text-center">WORKER RETURN</th>
                  <th className="text-end text-nowrap">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {dateWiseSummary.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="text-muted py-4">
                      No date-wise production records found for the selected range.
                    </td>
                  </tr>
                ) : (
                  dateWiseSummary.map((row) => (
                    <tr
                      key={row.date}
                      onClick={() => setSelectedSummaryDate(row.date)}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: activeSnapshotDate === row.date ? 'rgba(212, 175, 55, 0.08)' : undefined
                      }}
                    >
                      <td className="text-start fw-bold text-navy font-mono text-nowrap" style={{ color: '#0A192F' }}>
                        {row.date}
                      </td>
                      <td className="fw-semibold">{row.total}</td>
                      <td className="font-mono fw-semibold text-primary">{row.roughWeight.toFixed(3)} ct</td>
                      <td>
                        <span className="badge px-2.5 py-1.5 fw-bold" style={{ backgroundColor: '#FEF3C7', color: '#B45309', border: '1px solid #FCD34D' }}>
                          {row.inProgress}
                        </span>
                      </td>
                      <td>
                        <span className="badge px-2.5 py-1.5 fw-bold" style={{ backgroundColor: '#DCFCE7', color: '#15803D', border: '1px solid #86EFAC' }}>
                          {row.completed}
                        </span>
                      </td>
                      <td className="font-mono fw-bold text-success">{row.completedWeight.toFixed(3)} ct</td>
                      <td>
                        <span className="badge px-2.5 py-1.5 fw-bold" style={{ backgroundColor: '#F1F5F9', color: '#475569', border: '1px solid #CBD5E1' }}>
                          {row.pending}
                        </span>
                      </td>
                      <td>
                        <span className="badge px-2.5 py-1.5 fw-bold" style={{ backgroundColor: '#FFF7ED', color: '#C2410C', border: '1px solid #FED7AA' }}>
                          {row.workerReturn}
                        </span>
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary rounded-pill px-2.5 py-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            setHistoryDateFilter(row.date);
                            setActiveSection('history');
                            setCurrentPage(1);
                          }}
                        >
                          View Stones
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Assigned Diamond History Table */}
      {activeSection === 'history' && (
      <div className="card card-custom p-4 shadow-sm">
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
          <div className="d-flex align-items-center flex-wrap gap-2">
            <h6 className="font-heading fw-bold text-navy mb-0 d-flex align-items-center" style={{ color: '#0A192F' }}>
              <Gem size={18} className="me-2 text-warning" /> Diamond Work Assignment History
            </h6>
            <span className="badge font-mono fw-bold px-2.5 py-1" style={{ backgroundColor: '#F1F5F9', color: '#0A192F', border: '1px solid #CBD5E1' }}>
              {workerDiamonds.length} Total
            </span>
            {historyDateFilter && (
              <span className="badge bg-warning-subtle text-dark border border-warning d-inline-flex align-items-center gap-1.5 px-2.5 py-1">
                <span>Date: {historyDateFilter}</span>
                <button
                  type="button"
                  className="btn-close"
                  style={{ fontSize: '0.55rem' }}
                  aria-label="Clear date filter"
                  onClick={() => {
                    setHistoryDateFilter('');
                    setCurrentPage(1);
                  }}
                />
              </span>
            )}
          </div>

          {/* Search, Company & Status Filters */}
          <div className="d-flex flex-wrap align-items-center gap-2">
            <div className="position-relative" style={{ minWidth: '180px' }}>
              <Search size={14} className="position-absolute top-50 start-0 translate-middle-y ms-2.5 text-muted" />
              <input
                type="text"
                className="form-control form-control-sm ps-4 pe-2"
                placeholder="Search barcode or company..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>

            <select
              className="form-select form-select-sm fw-medium"
              style={{ width: 'auto', minWidth: '150px', fontSize: '0.825rem' }}
              value={companyFilter}
              onChange={(e) => {
                setCompanyFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">All Companies</option>
              {companyBreakdown.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.code ? `(${c.code})` : ''}
                </option>
              ))}
            </select>

            <select
              className="form-select form-select-sm fw-medium"
              style={{ width: 'auto', minWidth: '130px', fontSize: '0.825rem' }}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="ASSIGNED">ASSIGNED</option>
              <option value="IN PROGRESS">IN PROGRESS</option>
              <option value="WORK COMPLETED">WORK COMPLETED</option>
              <option value="DEPOSITED">DEPOSITED</option>
              <option value="VERIFIED">VERIFIED</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="RETURNED">RETURNED (Submitted to Co.)</option>
              <option value="WORKER RETURN">WORKER RETURN (Unable to Work)</option>
              <option value="REWORK">REWORK</option>
            </select>

            {(searchTerm || statusFilter || companyFilter || historyDateFilter) && (
              <button
                className="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1"
                style={{ fontSize: '0.78rem' }}
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('');
                  setCompanyFilter('');
                  setHistoryDateFilter('');
                  setCurrentPage(1);
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Company-Wise Filter Pills + Selected Filter Summary Badges */}
        {companyBreakdown.length > 0 && (
          <div className="p-3 rounded-3 bg-light border mb-3">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <div className="d-flex align-items-center gap-1.5 small fw-bold text-navy">
                <Building2 size={14} className="text-warning" />
                <span>Company-Wise Filter</span>
              </div>
              <div className="d-flex flex-wrap align-items-center gap-2 small">
                <span className="badge bg-white text-dark border font-mono">
                  Total: {historyFilterStats.totalCount} ({historyFilterStats.totalWt.toFixed(3)} ct)
                </span>
                <span className="badge bg-success-subtle text-success border border-success-subtle font-mono">
                  Completed: {historyFilterStats.completedCount} ({historyFilterStats.completedWt.toFixed(3)} ct)
                </span>
                <span className="badge bg-warning-subtle text-dark border border-warning-subtle font-mono">
                  Pending/Active: {historyFilterStats.pendingCount} ({historyFilterStats.pendingWt.toFixed(3)} ct)
                </span>
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className={`btn btn-sm rounded-pill px-3 py-1 fw-semibold ${
                  !companyFilter ? 'btn-navy text-white' : 'btn-outline-secondary bg-white text-dark'
                }`}
                style={{
                  backgroundColor: !companyFilter ? '#0A192F' : '#FFFFFF',
                  borderColor: !companyFilter ? '#0A192F' : '#CBD5E1',
                  fontSize: '0.78rem'
                }}
                onClick={() => {
                  setCompanyFilter('');
                  setCurrentPage(1);
                }}
              >
                All ({workerDiamonds.length})
              </button>
              {companyBreakdown.map((c) => {
                const isSelected = companyFilter === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`btn btn-sm rounded-pill px-3 py-1 fw-semibold d-inline-flex align-items-center gap-1.5 ${
                      isSelected ? 'btn-navy text-white' : 'btn-outline-secondary bg-white text-dark'
                    }`}
                    style={{
                      backgroundColor: isSelected ? '#0A192F' : '#FFFFFF',
                      borderColor: isSelected ? '#0A192F' : '#CBD5E1',
                      fontSize: '0.78rem'
                    }}
                    onClick={() => {
                      setCompanyFilter(isSelected ? '' : c.id);
                      setCurrentPage(1);
                    }}
                  >
                    <span>{c.name}</span>
                    <span className={`badge rounded-pill font-mono ${isSelected ? 'bg-warning text-dark' : 'bg-light text-secondary border'}`}>
                      {c.count} • {c.weight.toFixed(2)} ct
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="table-responsive">
          <table className="table table-custom table-sticky-first table-hover align-middle mb-0">
            <thead>
              <tr>
                <th style={{ width: '45px' }}>#</th>
                <th>Barcode</th>
                <th>Company</th>
                <th>Shape</th>
                <th>Weight</th>
                <th>Assigned Date</th>
                <th>Completed Date</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {workerDiamonds.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-4 text-muted">
                    No diamond assignments recorded for this worker.
                  </td>
                </tr>
              ) : filteredDiamonds.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-4 text-muted">
                    No diamonds found matching your search criteria.
                  </td>
                </tr>
              ) : (
                paginatedDiamonds.map((d, idx) => (
                  <tr key={d.id}>
                    <td className="text-muted small font-mono fw-semibold">
                      {startIndex + idx + 1}
                    </td>
                    <td>
                      <span className="font-heading fw-bold text-navy">{d.barcode}</span>
                    </td>
                    <td>
                      <span className="fw-semibold text-dark">{d.companyName}</span>
                      <span className="badge bg-light text-navy border ms-2">{d.companyCode}</span>
                    </td>
                    <td className="small">{d.shape || d.size || '-'}</td>
                    <td className="fw-semibold">{d.weight} ct</td>
                    <td className="small text-muted">{d.assignedDate || d.receivedDate}</td>
                    <td className="small text-muted">{d.completedDate || '-'}</td>
                    <td>
                      <Badge status={d.status} />
                    </td>
                    <td className="text-end">
                      <button
                        className="btn btn-sm btn-outline-primary rounded-pill px-3"
                        onClick={() => handleOpenTimeline(d)}
                      >
                        <Eye size={14} className="me-1" /> View Timeline
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalCount > 0 && (
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 pt-3 mt-3 border-top">
            {/* Left: Summary and Page Size Selector */}
            <div className="d-flex align-items-center flex-wrap gap-2 text-muted small">
              <span>
                Showing Sr No <strong className="text-dark font-mono">{startIndex + 1}</strong> to{' '}
                <strong className="text-dark font-mono">{endIndex}</strong> of{' '}
                <strong className="text-navy font-mono" style={{ color: '#0A192F' }}>{totalCount}</strong> assignments
              </span>
              <span className="text-muted d-none d-sm-inline">•</span>
              <div className="d-inline-flex align-items-center gap-1.5">
                <label htmlFor="workerPageSizeSelect" className="text-muted small mb-0 text-nowrap">Show per page:</label>
                <select
                  id="workerPageSizeSelect"
                  className="form-select form-select-sm py-1 px-2 fw-semibold border shadow-none"
                  style={{ width: 'auto', minWidth: '70px', fontSize: '0.8rem' }}
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            {/* Right: Page Navigation Buttons */}
            <div className="d-flex align-items-center gap-1">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary rounded-pill px-2 py-1 d-flex align-items-center justify-content-center shadow-none"
                style={{ width: '32px', height: '32px' }}
                onClick={() => setCurrentPage(1)}
                disabled={safeCurrentPage === 1}
                title="First Page"
              >
                <ChevronsLeft size={16} />
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary rounded-pill px-2 py-1 d-flex align-items-center justify-content-center shadow-none"
                style={{ width: '32px', height: '32px' }}
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={safeCurrentPage === 1}
                title="Previous Page"
              >
                <ChevronLeft size={16} />
              </button>

              {/* Numbered Page Buttons */}
              <div className="d-flex align-items-center gap-1 mx-1">
                {(() => {
                  const pages = [];
                  const maxButtons = 5;
                  let start = Math.max(1, safeCurrentPage - 2);
                  let end = Math.min(totalPages, start + maxButtons - 1);
                  if (end - start + 1 < maxButtons) {
                    start = Math.max(1, end - maxButtons + 1);
                  }
                  for (let p = start; p <= end; p++) {
                    pages.push(p);
                  }
                  return pages.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`btn btn-sm rounded-pill fw-bold font-mono px-2.5 py-1 ${p === safeCurrentPage
                          ? 'btn-navy text-white shadow-xs'
                          : 'btn-outline-secondary border-0 text-dark'
                        }`}
                      style={{
                        minWidth: '32px',
                        height: '32px',
                        backgroundColor: p === safeCurrentPage ? '#0A192F' : 'transparent',
                        borderColor: p === safeCurrentPage ? '#0A192F' : 'transparent',
                        fontSize: '0.825rem'
                      }}
                      onClick={() => setCurrentPage(p)}
                    >
                      {p}
                    </button>
                  ));
                })()}
              </div>

              <button
                type="button"
                className="btn btn-sm btn-outline-secondary rounded-pill px-2 py-1 d-flex align-items-center justify-content-center shadow-none"
                style={{ width: '32px', height: '32px' }}
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={safeCurrentPage === totalPages}
                title="Next Page"
              >
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary rounded-pill px-2 py-1 d-flex align-items-center justify-content-center shadow-none"
                style={{ width: '32px', height: '32px' }}
                onClick={() => setCurrentPage(totalPages)}
                disabled={safeCurrentPage === totalPages}
                title="Last Page"
              >
                <ChevronsRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
      )}

      <DiamondTimelineModal
        isOpen={isTimelineOpen}
        onClose={() => setIsTimelineOpen(false)}
        diamond={selectedDiamond}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          if (!isDeleting) {
            setShowDeleteModal(false);
            setDeleteError('');
          }
        }}
        onConfirm={confirmDeleteWorker}
        errorMessage={deleteError}
        secondaryActionText={deleteError && worker.status !== 'INACTIVE' ? 'Mark Inactive Instead' : ''}
        onSecondaryAction={handleDeactivateWorker}
        isLoading={isDeleting}
        title="Delete Artisan Worker"
        message={`Are you sure you want to permanently delete artisan "${worker.name}" (${worker.employeeId || 'ID Pending'})?${totalAssigned > 0
            ? ` WARNING: This artisan has ${totalAssigned} diamond records in their assignment history.`
            : ''
          } This action cannot be undone.`}
        confirmText="Delete Worker"
        cancelText="Keep Worker"
        confirmVariant="danger"
        icon="delete"
      />
    </PrivateLayout>
  );
};

export default WorkerDetails;
