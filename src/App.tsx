import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { JudgeTourModal } from './components/common/JudgeTourModal';
import { StudentDashboard } from './components/dashboard/StudentDashboard';
import { CampusAIAssistant } from './components/campus-ai/CampusAIAssistant';
import { SmartAttendView } from './components/smart-attend/SmartAttendView';
import { SmartCanteenView } from './components/canteen/SmartCanteenView';
import { CertificatesView } from './components/certificates/CertificatesView';
import { HelpdeskView } from './components/helpdesk/HelpdeskView';
import { AcademicsView } from './components/academics/AcademicsView';
import { FeesView } from './components/fees/FeesView';
import { TransportHostelView } from './components/transport/TransportHostelView';
import { AdminAnalyticsView } from './components/admin/AdminAnalyticsView';
import { FacultyDashboard } from './components/faculty/FacultyDashboard';

const MainContent: React.FC = () => {
  const { activeTab } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const pageVariants = {
    initial: {
      opacity: 0,
      y: shouldReduceMotion ? 0 : 8,
    },
    animate: {
      opacity: 1,
      y: 0,
      transition: {
        duration: shouldReduceMotion ? 0.05 : 0.22,
        ease: [0.25, 1, 0.5, 1] as const,
      },
    },
    exit: {
      opacity: 0,
      y: shouldReduceMotion ? 0 : -6,
      transition: {
        duration: shouldReduceMotion ? 0.05 : 0.15,
      },
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased transition-colors duration-200 selection:bg-indigo-500/20 dark:selection:bg-indigo-500/30 selection:text-indigo-800 dark:selection:text-indigo-200">
      {/* Top Header */}
      <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

      {/* Main Layout Body */}
      <div className="flex-1 flex w-full max-w-[1700px] mx-auto overflow-hidden">
        {/* Navigation Sidebar */}
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Dynamic Active Tab Viewport with smooth crossfade & slide */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-6 relative focus:outline-none" tabIndex={-1}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full"
            >
              {activeTab === 'dashboard' && <StudentDashboard />}
              {activeTab === 'campus-ai' && <CampusAIAssistant />}
              {activeTab === 'smart-attend' && <SmartAttendView />}
              {activeTab === 'canteen' && <SmartCanteenView />}
              {activeTab === 'certificates' && <CertificatesView />}
              {activeTab === 'helpdesk' && <HelpdeskView />}
              {activeTab === 'academics' && <AcademicsView />}
              {activeTab === 'fees' && <FeesView />}
              {activeTab === 'transport' && <TransportHostelView />}
              {activeTab === 'faculty' && <FacultyDashboard />}
              {activeTab === 'admin' && <AdminAnalyticsView />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Guided Judge Evaluation Tour Modal */}
      <JudgeTourModal />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}
