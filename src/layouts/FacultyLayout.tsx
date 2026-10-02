import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../auth/useAuth';
import { SmartUniLogo } from '../components/common/SmartUniLogo';
import {
  LayoutDashboard, Radio, BookOpen, Users, UserCircle2,
  ChevronRight, LogOut, Menu, X, GraduationCap, Bell,
  CheckSquare
} from 'lucide-react';

interface NavItem {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard',          to: '/faculty',                  icon: LayoutDashboard },
  { label: 'Session Launcher',   to: '/faculty/session-launcher', icon: Radio },
  { label: 'Live Attendance',    to: '/faculty/attendance',       icon: CheckSquare },
  { label: 'Gradebook',          to: '/faculty/courses',          icon: BookOpen },
  { label: 'Student Requests',   to: '/faculty/requests',         icon: Users },
  { label: 'Profile',            to: '/faculty/profile',          icon: UserCircle2 },
];

export const FacultyLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const currentItem = NAV_ITEMS.find(n => location.pathname === n.to || (n.to !== '/faculty' && location.pathname.startsWith(n.to)));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans">
      {/* Sidebar */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 256, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="shrink-0 h-screen sticky top-0 flex flex-col bg-indigo-950 border-r border-indigo-900/50 overflow-hidden z-30"
          >
            {/* Brand with SmartUni.Ai Logo */}
            <div className="h-20 px-3.5 flex flex-col justify-center border-b border-indigo-900/50 bg-indigo-950/80">
              <div className="flex items-center justify-between">
                <SmartUniLogo
                  variant="full"
                  showTagline={true}
                  className="h-9 w-auto max-w-[172px] cursor-pointer"
                />
                <span className="px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider rounded bg-indigo-500/30 text-indigo-200 border border-indigo-400/40">
                  Faculty
                </span>
              </div>
            </div>

            {/* Nav */}
            <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
              {NAV_ITEMS.map((item, i) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.to || (item.to !== '/faculty' && location.pathname.startsWith(item.to));
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/faculty'}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                        : 'text-indigo-300 hover:text-white hover:bg-indigo-900/60'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                    {isActive && <ChevronRight className="w-3 h-3 ml-auto shrink-0" />}
                  </NavLink>
                );
              })}
            </nav>

            {/* User footer */}
            <div className="p-3 border-t border-indigo-900/50 space-y-2">
              <div className="flex items-center gap-2 px-2">
                <img src={user?.avatar} alt={user?.name} className="w-7 h-7 rounded-lg object-cover border border-indigo-700" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{user?.name}</p>
                  <p className="text-[10px] text-indigo-300 truncate">{user?.designation || 'Faculty'}</p>
                </div>
              </div>
              <button
                onClick={logout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-indigo-950/80 backdrop-blur border-b border-indigo-900/50 px-4 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(v => !v)}
              className="p-2 rounded-xl hover:bg-indigo-900 text-indigo-400 hover:text-white transition-colors"
            >
              {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            {!sidebarOpen && (
              <SmartUniLogo
                variant="compact"
                showTagline={false}
                className="h-7 w-auto max-w-[130px]"
              />
            )}
            <div className="flex items-center gap-1.5 text-xs text-indigo-300">
              <span className="text-indigo-400 font-bold">Faculty</span>
              {currentItem && currentItem.to !== '/faculty' && (
                <>
                  <ChevronRight className="w-3 h-3" />
                  <span className="text-white font-semibold">{currentItem.label}</span>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/')}
              className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold hover:bg-slate-700 transition-colors"
            >
              → Student View
            </button>
            <button className="p-2 rounded-xl hover:bg-indigo-900 text-indigo-400 hover:text-white transition-colors">
              <Bell className="w-4 h-4" />
            </button>
          </div>
        </header>
        <main className="flex-1 p-5 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
