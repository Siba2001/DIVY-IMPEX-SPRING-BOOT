import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { AuthProvider } from './context/AuthContext';
import { DiamondProvider } from './context/DiamondContext';

// Public Pages (Lazy Loaded)
const Home = lazy(() => import('./pages/public/Home'));
const About = lazy(() => import('./pages/public/About'));
const DiamondsPublic = lazy(() => import('./pages/public/DiamondsPublic'));
const Manufacturing = lazy(() => import('./pages/public/Manufacturing'));
const Contact = lazy(() => import('./pages/public/Contact'));
const Login = lazy(() => import('./pages/public/Login'));

// Private Pages (Lazy Loaded)
const Dashboard = lazy(() => import('./pages/private/Dashboard'));
const Companies = lazy(() => import('./pages/private/Companies'));
const CompanyDetails = lazy(() => import('./pages/private/CompanyDetails'));
const DiamondReceiving = lazy(() => import('./pages/private/DiamondReceiving'));
const DiamondList = lazy(() => import('./pages/private/DiamondList'));
const WorkerAssignment = lazy(() => import('./pages/private/WorkerAssignment'));
const Workers = lazy(() => import('./pages/private/Workers'));
const WorkerDetails = lazy(() => import('./pages/private/WorkerDetails'));
const WorkerDashboard = lazy(() => import('./pages/private/WorkerDashboard'));
const DepositVerification = lazy(() => import('./pages/private/DepositVerification'));
const Stock = lazy(() => import('./pages/private/Stock'));
const Reports = lazy(() => import('./pages/private/Reports'));
const CompanySubmission = lazy(() => import('./pages/private/CompanySubmission'));
const WorkerPayments = lazy(() => import('./pages/private/WorkerPayments'));
const AdminCredentials = lazy(() => import('./pages/private/AdminCredentials'));

const RouteLoadingFallback = () => (
  <div className="d-flex align-items-center justify-content-center min-vh-100">
    <div className="spinner-border text-primary" role="status">
      <span className="visually-hidden">Loading...</span>
    </div>
  </div>
);

// Auto Scroll To Top Component on Route Change
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant'
    });
  }, [pathname]);

  return null;
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <DiamondProvider>
          <Router>
            <ScrollToTop />
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                {/* Public Portfolio Routes */}
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/diamonds" element={<DiamondsPublic />} />
                <Route path="/diamonds-showcase" element={<DiamondsPublic />} />
                <Route path="/manufacturing" element={<Manufacturing />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/login" element={<Login />} />

                {/* Private Management Routes */}
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/diamonds-list" element={<DiamondList />} />
                <Route path="/companies" element={<Companies />} />
                <Route path="/companies/:id" element={<CompanyDetails />} />
                <Route path="/diamond-receiving" element={<DiamondReceiving />} />
                <Route path="/assignment" element={<WorkerAssignment />} />
                <Route path="/workers" element={<Workers />} />
                <Route path="/workers/:id" element={<WorkerDetails />} />
                <Route path="/worker-payments" element={<WorkerPayments />} />
                <Route path="/worker-dashboard" element={<WorkerDashboard />} />
                <Route path="/deposit" element={<DepositVerification />} />
                <Route path="/company-dispatch" element={<CompanySubmission />} />
                <Route path="/company-submission" element={<CompanySubmission />} />
                <Route path="/stock" element={<Stock />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/admin" element={<AdminCredentials />} />

                {/* Fallback Catch-All */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </Router>
        </DiamondProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
