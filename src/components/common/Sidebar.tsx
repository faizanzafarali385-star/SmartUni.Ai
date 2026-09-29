import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  Bot,
  Camera,
  Utensils,
  FileText,
  LifeBuoy,
  BookOpen,
  CreditCard,
  Bus,
  BarChart3,
  Users,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { activeTab, setActiveTab, currentRole, canteenOrders } = useApp();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const activeCanteenOrdersCount = canteenOrders.filter(
    o => o.status !== 'completed' && o.status !== 'cancelled'
  ).length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roleFilter: ['student', 'faculty', 'admin', 'canteen'] },
    { id: 'campus-ai', label: '3D CampusAI', icon: Bot, badge: 'Voice/3D' },
    { id: 'smart-attend', label: 'SmartAttend AI', icon: Camera, badge: 'Live' },
    { id: 'canteen', label: 'Smart Canteen', icon: Utensils, badge: activeCanteenOrdersCount > 0 ? `${activeCanteenOrdersCount}` : undefined },
    { id: 'certificates', label: 'Certificates & QR', icon: FileText },
    { id: 'helpdesk', label: 'AI Helpdesk', icon: LifeBuoy },
    { id: 'academics', label: 'Academics & Exams', icon: BookOpen },
    { id: 'fees', label: 'Fees & Receipts', icon: CreditCard },
    { id: 'transport', label: 'Transit & Hostel', icon: Bus },
    { id: 'faculty', label: 'Faculty Roster', icon: Users, roleFilter: ['faculty', 'admin'] },
    { id: 'admin', label: 'Admin Analytics', icon: BarChart3, roleFilter: ['admin', 'student', 'faculty', 'canteen'] },
  ];

  const visibleNavItems = navItems.filter(
    item => !item.roleFilter || item.roleFilter.includes(currentRole)
  );

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.035,
        delayChildren: 0.05,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, x: shouldReduceMotion ? 0 : -8 },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        duration: shouldReduceMotion ? 0.01 : 0.2,
      },
    },
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <motion.aside
        animate={{ width: isCollapsed ? 76 : 240 }}
        transition={{ duration: shouldReduceMotion ? 0.01 : 0.2, ease: [0.25, 1, 0.5, 1] }}
        className={`fixed top-0 bottom-0 left-0 z-50 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-r border-slate-200 dark:border-slate-800/80 p-3 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 lg:static lg:z-30 select-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-4">
          {/* Mobile Header Branding */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 lg:hidden">
            <span className="text-sm font-bold text-slate-900 dark:text-white font-mono">
              SmartUni<span className="text-indigo-600 dark:text-indigo-400">.Ai</span>
            </span>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              aria-label="Close Sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Collapse/Expand Toggle (Desktop only) */}
          <div className="hidden lg:flex items-center justify-between px-2">
            {!isCollapsed && (
              <span className="text-[11px] uppercase font-mono font-bold tracking-wider text-slate-400">
                Navigation
              </span>
            )}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors ml-auto"
              title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
              aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* Navigation Links with Stagger Entrance */}
          <motion.nav
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-1"
          >
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <motion.div key={item.id} variants={itemVariants}>
                  <button
                    onClick={() => {
                      setActiveTab(item.id);
                      if (onClose) onClose();
                    }}
                    title={isCollapsed ? item.label : undefined}
                    className={`relative w-full flex items-center ${
                      isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
                    } py-2 rounded-xl text-xs font-semibold transition-colors group outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      isActive
                        ? 'text-slate-900 dark:text-white font-bold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/60 dark:hover:bg-slate-900/60'
                    }`}
                  >
                    {/* Sliding active pill indicator via layoutId */}
                    {isActive && (
                      <motion.div
                        layoutId="activeNavPill"
                        className="absolute inset-0 bg-slate-100 dark:bg-slate-800/90 rounded-xl border border-slate-200/90 dark:border-slate-700/80 -z-10 shadow-xs"
                        transition={{
                          type: 'spring',
                          stiffness: 450,
                          damping: 35,
                        }}
                      />
                    )}

                    <div className="flex items-center gap-2.5 z-10">
                      <Icon
                        className={`w-4 h-4 transition-colors ${
                          isActive
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                        }`}
                      />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </div>

                    {!isCollapsed && item.badge && (
                      <span className="z-10 text-[10px] font-mono px-1.5 py-0.2 rounded-md font-semibold bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300/40 dark:border-slate-700">
                        {item.badge}
                      </span>
                    )}

                    {isCollapsed && item.badge && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-500" />
                    )}
                  </button>
                </motion.div>
              );
            })}
          </motion.nav>
        </div>

        {/* Bottom Platform Status Card */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
          {!isCollapsed ? (
            <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-2.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  Campus Node
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                Unified Institutional Core v2.4 • Active
              </p>
            </div>
          ) : (
            <div className="flex justify-center py-1 text-slate-400" title="Unified Campus Node Active">
              <ShieldCheck className="w-4 h-4 text-indigo-500" />
            </div>
          )}
        </div>
      </motion.aside>
    </>
  );
};
