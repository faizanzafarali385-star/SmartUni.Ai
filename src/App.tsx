import React, { useState, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { MobileBottomBar } from './components/common/MobileBottomBar';
import { JudgeTourModal } from './components/common/JudgeTourModal';
import { useMotionPreset } from './hooks/useMotionPreset';
import { Skeleton } from './components/ui/Skeleton';

// Core and Lazy-loaded view components
import { StudentDashboard } from './components/dashboard/StudentDashboard';

const CampusAIAssistant = lazy(() =>
  import('./components/campus-ai/CampusAIAssistant').then((m) => ({ default: m.CampusAIAssistant }))
);
const AttendanceOverviewView = lazy(() =>
  import('./components/attendance/AttendanceOverviewView').then((m) => ({ default: m.AttendanceOverviewView }))
);
const SmartAttendView = lazy(() =>
  import('./components/smart-attend/SmartAttendView').then((m) => ({ default: m.SmartAttendView }))
);
const AcademicsView = lazy(() =>
  import('./components/academics/AcademicsView').then((m) => ({ default: m.AcademicsView }))
);
const ExamsView = lazy(() =>
  import('./components/exams/ExamsView').then((m) => ({ default: m.ExamsView }))
);
const FeesView = lazy(() =>
  import('./components/fees/FeesView').then((m) => ({ default: m.FeesView }))
);
const CertificatesView = lazy(() =>
  import('./components/certificates/CertificatesView').then((m) => ({ default: m.CertificatesView }))
);
const SmartCanteenView = lazy(() =>
  import('./components/canteen/SmartCanteenView').then((m) => ({ default: m.SmartCanteenView }))
);
const HelpdeskView = lazy(() =>
  import('./components/helpdesk/HelpdeskView').then((m) => ({ default: m.HelpdeskView }))
);
const TransportHostelView = lazy(() =>
  import('./components/transport/TransportHostelView').then((m) => ({ default: m.TransportHostelView }))
);
const CampusLifeView = lazy(() =>
  import('./components/campus-life/CampusLifeView').then((m) => ({ default: m.CampusLifeView }))
);
const NotificationsView = lazy(() =>
  import('./components/notifications/NotificationsView').then((m) => ({ default: m.NotificationsView }))
);
const ProfileView = lazy(() =>
  import('./components/profile/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const FacultyDashboard = lazy(() =>
  import('./components/faculty/FacultyDashboard').then((m) => ({ default: m.FacultyDashboard }))
);
const AdminAnalyticsView = lazy(() =>
  import('./components/admin/AdminAnalyticsView').then((m) => ({ default: m.AdminAnalyticsView }))
);
const DesignSystemShowcase = lazy(() =>
  import('./pages/DesignSystemShowcase').then((m) => ({ default: m.DesignSystemShowcase }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
});

// Role Guard Component
const RoleGuard: React.FC<{
  allowedRoles: string[];
  children: React.ReactNode;
  fallbackMessage?: string;
}> = ({ allowedRoles, children }) => {
  const { currentRole, setCurrentRole } = useApp();

  if (!allowedRoles.includes(currentRole)) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 text-center space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Restricted Viewport ({allowedRoles.join('/')} Only)
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          This module is designed for institutional {allowedRoles.join(' and ')} staff. Currently logged in as{' '}
          <strong className="capitalize">{currentRole}</strong>.
        </p>
        <button
          onClick={() => setCurrentRole(allowedRoles[0] as any)}
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 transition-colors"
        >
          Switch to {allowedRoles[0]} Role
        </button>
      </div>
    );
  }

  return <>{children}</>;
};

// Route Viewport Skeleton fallback
const RouteFallback: React.FC = () => (
  <div className="max-w-6xl mx-auto space-y-4 py-6 px-2">
    <Skeleton className="h-8 w-48" />
    <Skeleton className="h-4 w-72" />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
    <Skeleton className="h-64 w-full mt-6" />
  </div>
);

const AppLayout: React.FC = () => {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pageTransition } = useMotionPreset();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased transition-colors duration-200 selection:bg-indigo-500/20 dark:selection:bg-indigo-500/30 selection:text-indigo-800 dark:selection:text-indigo-200">
      {/* Top Universal Header */}
      <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

      {/* Main Structural Body */}
      <div className="flex-1 flex w-full max-w-[1700px] mx-auto overflow-hidden pb-16 md:pb-0">
        {/* Navigation Sidebar */}
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Dynamic Route Viewport with animated page transition */}
        <main
          className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-6 relative focus:outline-none"
          tabIndex={-1}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              variants={pageTransition as any}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full"
            >
              <Suspense fallback={<RouteFallback />}>
                <Routes location={location}>
                  <Route path="/" element={<StudentDashboard />} />
                  <Route path="/campus-ai" element={<CampusAIAssistant />} />
                  <Route path="/attendance" element={<AttendanceOverviewView />} />
                  <Route path="/attendance/verify" element={<SmartAttendView />} />
                  <Route path="/smart-attend" element={<Navigate to="/attendance/verify" replace />} />
                  <Route path="/academics" element={<AcademicsView />} />
                  <Route path="/exams" element={<ExamsView />} />
                  <Route path="/fees" element={<FeesView />} />
                  <Route path="/certificates" element={<CertificatesView />} />
                  <Route path="/canteen" element={<SmartCanteenView />} />
                  <Route path="/helpdesk" element={<HelpdeskView />} />
                  <Route path="/transport-hostel" element={<TransportHostelView />} />
                  <Route path="/transport" element={<Navigate to="/transport-hostel" replace />} />
                  <Route path="/campus-life" element={<CampusLifeView />} />
                  <Route path="/notifications" element={<NotificationsView />} />
                  <Route path="/profile" element={<ProfileView />} />
                  <Route
                    path="/faculty"
                    element={
                      <RoleGuard allowedRoles={['faculty', 'admin']}>
                        <FacultyDashboard />
                      </RoleGuard>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <RoleGuard allowedRoles={['admin']}>
                        <AdminAnalyticsView />
                      </RoleGuard>
                    }
                  />
                  <Route path="/design-system" element={<DesignSystemShowcase />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <MobileBottomBar onOpenSidebar={() => setSidebarOpen(true)} />

      {/* Guided Judge Evaluation Tour Modal */}
      <JudgeTourModal />
    </div>
  );
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <BrowserRouter>
          <AppLayout />
        </BrowserRouter>
      </AppProvider>
    </QueryClientProvider>
  );
}
