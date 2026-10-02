import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../auth/useAuth';
import { SmartUniLogo } from '../components/common/SmartUniLogo';
import {
  LayoutDashboard, Users, GraduationCap, Building2, FileText,
  MessageSquareWarning, FolderOpen, BarChart3, Server,
  UserCircle2, ChevronRight, LogOut, Menu, X, ShieldCheck,
  Bell, Settings
} from 'lucide-react';

interface NavItem {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard',        to: '/admin',             icon: LayoutDashboard },
  { label: 'Students',         to: '/admin/students',    icon: GraduationCap },
  { label: 'Faculty',          to: '/admin/faculty',     icon: Users },
  { label: 'Departments',      to: '/admin/departments', icon: Building2 },
  { label: 'Examination',      to: '/admin/examination', icon: FileText },
  { label: 'Complaints',       to: '/admin/complaints',  icon: MessageSquareWarning },
  { label: 'Applications',     to: '/admin/applications',icon: FolderOpen },
  { label: 'Analytics',        to: '/admin/analytics',   icon: BarChart3 },
  { label: 'Campus Ops',       to: '/admin/campus-ops',  icon: Server },
  { label: 'Profile',          to: '/admin/profile',     icon: UserCircle2 },
];

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const currentItem = NAV_ITEMS.find(n => location.pathname === n.to || (n.to !== '/admin' && location.pathname.startsWith(n.to)));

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
            className="shrink-0 h-screen sticky top-0 flex flex-col bg-slate-900 border-r border-slate-800 overflow-hidden z-30"
          >
            {/* Brand with SmartUni.Ai Logo */}
            <div className="h-20 px-3.5 flex flex-col justify-center border-b border-slate-800 bg-slate-950/60">
              <div className="flex items-center justify-between">
                <SmartUniLogo
                  variant="full"
                  showTagline={true}
                  className="h-9 w-auto max-w-[172px] cursor-pointer"
                />
                <span className="px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  Admin
                </span>
              </div>
            </div>

            {/* Nav Tree */}
            <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
              {NAV_ITEMS.map((item, i) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.to || (item.to !== '/admin' && location.pathname.startsWith(item.to));
                const isFirst = i === 0;
                return (
                  <div key={item.to} className="relative">
                    {/* Tree connector lines */}
                    {!isFirst && (
                      <div className="absolute left-5 -top-0.5 w-px h-2 bg-slate-700/60" />
                    )}
                    <div className="absolute left-5 top-2 bottom-0 w-px bg-slate-700/40" style={{ display: i === NAV_ITEMS.length - 1 ? 'none' : 'block' }} />
                    <NavLink
                      to={item.to}
                      end={item.to === '/admin'}
                      className={`relative flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold ml-3 transition-all ${
                        isActive
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/25'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-3 border-t border-slate-700/60" />
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                      {isActive && <ChevronRight className="w-3 h-3 ml-auto shrink-0" />}
                    </NavLink>
                  </div>
                );
              })}
            </nav>

            {/* User footer */}
            <div className="p-3 border-t border-slate-800 space-y-2">
              <div className="flex items-center gap-2 px-2">
                <img src={user?.avatar} alt={user?.name} className="w-7 h-7 rounded-lg object-cover border border-slate-700" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{user?.name}</p>
                  <p className="text-[10px] text-slate-400 truncate">Super Administrator</p>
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

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-slate-900/80 backdrop-blur border-b border-slate-800 px-4 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(v => !v)}
              className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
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
            {/* Breadcrumb */}
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className="text-amber-400 font-bold">Admin</span>
              {currentItem && currentItem.to !== '/admin' && (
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
              className="px-3 py-1.5 rounded-lg bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 text-xs font-semibold hover:bg-indigo-600/30 transition-colors"
            >
              → Student View
            </button>
            <button className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors relative">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500" />
            </button>
            <button className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors">
              <Settings className="w-4 h-4" />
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
