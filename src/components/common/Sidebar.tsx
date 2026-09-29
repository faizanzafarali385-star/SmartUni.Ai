import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { SmartUniLogo } from './SmartUniLogo';
import {
  LayoutDashboard,
  Bot,
  ShieldCheck,
  Camera,
  BookOpen,
  Calendar,
  CreditCard,
  FileText,
  Utensils,
  LifeBuoy,
  Bus,
  Sparkles,
  Bell,
  User,
  Users,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

interface NavItemDef {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  badgeTone?: 'primary' | 'ai' | 'warning' | 'success';
  roleFilter?: string[];
}

interface NavGroupDef {
  id: string;
  title: string;
  items: NavItemDef[];
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { currentRole, canteenOrders, notifications } = useApp();
  const shouldReduceMotion = useReducedMotion();

  // Persist collapsed state
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('smartuni_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const updateSidebarVar = (collapsed: boolean) => {
    const isLg = window.innerWidth >= 1024;
    document.documentElement.style.setProperty(
      '--sidebar-w',
      isLg ? (collapsed ? '76px' : '240px') : '0px'
    );
  };

  useEffect(() => {
    try {
      localStorage.setItem('smartuni_sidebar_collapsed', String(isCollapsed));
    } catch {
      // ignore storage errors
    }
    updateSidebarVar(isCollapsed);
  }, [isCollapsed]);

  // Set initial value on mount and keep in sync with window resize
  useEffect(() => {
    updateSidebarVar(isCollapsed);
    const onResize = () => updateSidebarVar(isCollapsed);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCollapsed]);


  const activeOrdersCount = canteenOrders.filter(
    (o) => o.status !== 'completed' && o.status !== 'cancelled'
  ).length;

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  const groups: NavGroupDef[] = [
    {
      id: 'command',
      title: 'Command',
      items: [
        { to: '/', label: 'Command Center', icon: LayoutDashboard },
        { to: '/campus-ai', label: 'CampusAI 3D', icon: Bot, badge: 'Voice/3D', badgeTone: 'ai' },
      ],
    },
    {
      id: 'learn',
      title: 'Learn',
      items: [
        { to: '/attendance', label: 'Attendance', icon: ShieldCheck },
        { to: '/attendance/verify', label: 'SmartAttend AI', icon: Camera, badge: 'Live', badgeTone: 'success' },
        { to: '/academics', label: 'Academics', icon: BookOpen },
        { to: '/exams', label: 'Exams & Schedule', icon: Calendar },
      ],
    },
    {
      id: 'services',
      title: 'Services',
      items: [
        { to: '/fees', label: 'Fees & Finance', icon: CreditCard },
        { to: '/certificates', label: 'Certificates & QR', icon: FileText },
        { to: '/canteen', label: 'Smart Canteen', icon: Utensils, badge: activeOrdersCount > 0 ? `${activeOrdersCount}` : undefined, badgeTone: 'warning' },
        { to: '/helpdesk', label: 'AI Helpdesk', icon: LifeBuoy },
        { to: '/transport-hostel', label: 'Transport & Hostel', icon: Bus },
      ],
    },
    {
      id: 'life',
      title: 'Life & Profile',
      items: [
        { to: '/campus-life', label: 'Campus Life', icon: Sparkles },
        { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadNotificationsCount > 0 ? `${unreadNotificationsCount}` : undefined, badgeTone: 'primary' },
        { to: '/profile', label: 'Profile & Settings', icon: User },
      ],
    },
  ];

  // Faculty and Admin special groups
  if (['faculty', 'admin'].includes(currentRole)) {
    groups.push({
      id: 'faculty_tools',
      title: 'Faculty',
      items: [
        { to: '/faculty', label: 'Faculty Roster', icon: Users, roleFilter: ['faculty', 'admin'] },
      ],
    });
  }

  if (currentRole === 'admin') {
    groups.push({
      id: 'admin_tools',
      title: 'Administration',
      items: [
        { to: '/admin', label: 'Admin Analytics', icon: BarChart3, roleFilter: ['admin'] },
      ],
    });
  }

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
        transition={{ duration: shouldReduceMotion ? 0.01 : 0.2, ease: [0.16, 1, 0.3, 1] }}
        className={`fixed top-0 lg:top-16 bottom-0 left-0 z-50 lg:z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-r border-slate-200 dark:border-slate-800/80 p-2.5 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 select-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-4 overflow-y-auto max-h-full pr-0.5">
          {/* Mobile Header Branding */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 lg:hidden">
            <SmartUniLogo variant="full" showTagline={true} className="h-8 sm:h-8.5 w-auto max-w-[200px]" />
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              aria-label="Close Sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Desktop Expand / Collapse Toggle */}
          <div className="hidden lg:flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800/80">
            {!isCollapsed && (
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 px-2">
                Navigation
              </span>
            )}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ml-auto"
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* Navigation Groups */}
          <div className="space-y-4">
            {groups.map((group) => (
              <div key={group.id} className="space-y-1">
                {!isCollapsed && (
                  <p className="px-2.5 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {group.title}
                  </p>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/'}
                        onClick={() => {
                          if (window.innerWidth < 1024 && onClose) onClose();
                        }}
                        title={isCollapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'group relative flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-all duration-150',
                            isActive
                              ? 'text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50/80 dark:bg-indigo-950/40 shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {/* Active Route Pill Indicator */}
                            {isActive && (
                              <motion.span
                                layoutId="activeNavIndicator"
                                className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-indigo-600 dark:bg-indigo-400"
                                transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                              />
                            )}

                            <Icon
                              className={cn(
                                'w-4 h-4 shrink-0 transition-colors',
                                isActive
                                  ? 'text-indigo-600 dark:text-indigo-400'
                                  : 'text-slate-500 group-hover:text-slate-900 dark:group-hover:text-slate-200'
                              )}
                            />

                            {!isCollapsed && (
                              <div className="flex-1 flex items-center justify-between truncate">
                                <span className="truncate">{item.label}</span>
                                {item.badge && (
                                  <span
                                    className={cn(
                                      'text-[10px] font-mono px-1.5 py-0.2 rounded-full font-bold ml-1.5 shrink-0',
                                      item.badgeTone === 'ai'
                                        ? 'bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300'
                                        : item.badgeTone === 'warning'
                                        ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                                        : item.badgeTone === 'success'
                                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                        : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                                    )}
                                  >
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Version Indicator */}
        <div className="hidden lg:flex items-center justify-center pt-2 border-t border-slate-100 dark:border-slate-800/80">
          {!isCollapsed && (
            <span className="text-[11px] text-slate-400 font-mono px-2">
              v2.6 Core
            </span>
          )}
        </div>
      </motion.aside>
    </>
  );
};
