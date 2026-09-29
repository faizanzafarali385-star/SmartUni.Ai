import React, { useState } from 'react';
import { useScroll, useMotionValueEvent, motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';
import {
  Bell,
  Sparkles,
  SlidersHorizontal,
  ChevronDown,
  Check,
  Menu,
  GraduationCap,
  Sun,
  Moon,
  ShieldCheck,
  User,
  X
} from 'lucide-react';

interface HeaderProps {
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
  const {
    currentRole,
    setCurrentRole,
    currentUser,
    notifications,
    markNotificationRead,
    setActiveTab,
    startDemoTour,
    theme,
    toggleTheme
  } = useApp();

  const [isScrolled, setIsScrolled] = useState(false);
  const [isNotifDropdownOpen, setIsNotifDropdownOpen] = useState(false);
  const [isDemoControlsOpen, setIsDemoControlsOpen] = useState(false);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (latest) => {
    setIsScrolled(latest > 8);
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  const roles: { role: UserRole; label: string; icon: string; title: string; desc: string }[] = [
    { role: 'student', label: 'Student Persona', icon: '🎓', title: 'Faizan Ali', desc: 'B.Tech CSE Sem 6 • ID: 21BCSE089' },
    { role: 'faculty', label: 'Faculty Persona', icon: '👨‍🏫', title: 'Prof. Rajesh Sharma', desc: 'Head of Labs • Computer Science' },
    { role: 'admin', label: 'Administrator', icon: '🏛️', title: 'Dr. Sunita Verma', desc: 'Dean of Academic Affairs' },
    { role: 'canteen', label: 'Canteen Staff', icon: '🍳', title: 'Ramesh Kumar', desc: 'Kitchen Lead • Central Cafeteria' },
  ];

  return (
    <header
      className={`sticky top-0 z-40 w-full bg-white/90 dark:bg-slate-950/90 backdrop-blur-md px-4 py-2.5 transition-all duration-200 border-b ${
        isScrolled
          ? 'border-slate-200 dark:border-slate-800 shadow-md shadow-slate-900/5'
          : 'border-slate-100 dark:border-slate-900 shadow-none'
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Left: Mobile Toggle & Brand Logo */}
        <div className="flex items-center gap-3">
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              aria-label="Toggle Navigation Sidebar"
              className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors focus-visible:outline-none"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <div
            onClick={() => setActiveTab('dashboard')}
            className="cursor-pointer flex items-center gap-2.5 group select-none"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && setActiveTab('dashboard')}
            aria-label="Go to Dashboard"
          >
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-600/30 group-hover:bg-indigo-500 transition-colors">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 leading-none">
                <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white font-mono">
                  SmartUni<span className="text-indigo-600 dark:text-indigo-400">.Ai</span>
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800">
                  Campus OS
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tracking-normal hidden sm:block mt-0.5">
                Intelligent University Digital Workspace
              </p>
            </div>
          </div>
        </div>

        {/* Right: Actions, Demo Controls, Theme Toggle, Notifications & Profile */}
        <div className="flex items-center gap-2">
          {/* Demo Controls Popover Trigger (Consolidates Role Switcher & Judge Demo Tour) */}
          <div className="relative">
            <button
              onClick={() => {
                setIsDemoControlsOpen(!isDemoControlsOpen);
                setIsNotifDropdownOpen(false);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-2 transition-all ${
                isDemoControlsOpen
                  ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                  : 'bg-slate-100/80 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
              title="Open Judge & Demo Controls"
              aria-expanded={isDemoControlsOpen}
              aria-label="Demo controls"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden sm:inline font-semibold">Demo Controls</span>
              <span className="text-[11px] px-1.5 py-0.2 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 capitalize font-mono">
                {currentRole}
              </span>
              <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${isDemoControlsOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Compact Demo Controls Popover */}
            <AnimatePresence>
              {isDemoControlsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-72 sm:w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-3 z-50 space-y-3"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-500" />
                        Judge & Demo Harness
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Switch user context or launch guided tour</p>
                    </div>
                    <button
                      onClick={() => setIsDemoControlsOpen(false)}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Guided Tour Primary Action */}
                  <button
                    onClick={() => {
                      setIsDemoControlsOpen(false);
                      startDemoTour();
                    }}
                    className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-all"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Start Judge Evaluation Tour</span>
                  </button>

                  {/* Persona Switcher List */}
                  <div className="space-y-1">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold px-1">
                      Active User Persona
                    </p>
                    {roles.map((r) => {
                      const isSelected = currentRole === r.role;
                      return (
                        <button
                          key={r.role}
                          onClick={() => {
                            setCurrentRole(r.role);
                            if (r.role === 'faculty') setActiveTab('faculty');
                            else if (r.role === 'canteen') setActiveTab('canteen');
                            else if (r.role === 'admin') setActiveTab('admin');
                            else setActiveTab('dashboard');
                            setIsDemoControlsOpen(false);
                          }}
                          className={`w-full text-left p-2 rounded-xl transition-all flex items-center justify-between ${
                            isSelected
                              ? 'bg-slate-100 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="text-base">{r.icon}</span>
                            <div>
                              <p className="text-xs font-bold leading-tight flex items-center gap-1.5">
                                {r.label}
                                {isSelected && (
                                  <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono font-normal">
                                    (Active)
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[190px]">
                                {r.title} • {r.desc}
                              </p>
                            </div>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Theme Toggle - Icon only, clean neutral style */}
          <button
            onClick={toggleTheme}
            className="w-9 h-9 rounded-xl bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors flex items-center justify-center"
            title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setIsNotifDropdownOpen(!isNotifDropdownOpen);
                setIsDemoControlsOpen(false);
              }}
              className="w-9 h-9 rounded-xl bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white relative transition-colors flex items-center justify-center"
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center font-mono">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification Menu */}
            <AnimatePresence>
              {isNotifDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-3.5 space-y-2.5 z-50"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-indigo-500" />
                      Notifications & Alerts
                    </h4>
                    <span className="text-[11px] font-mono text-slate-500">{unreadCount} Unread</span>
                  </div>

                  <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          markNotificationRead(n.id);
                          if (n.actionLink) setActiveTab(n.actionLink);
                          setIsNotifDropdownOpen(false);
                        }}
                        className={`p-2.5 rounded-xl cursor-pointer text-xs space-y-1 transition-colors border ${
                          n.read
                            ? 'bg-slate-50/60 dark:bg-slate-950/40 border-slate-100 dark:border-slate-800/60 text-slate-600 dark:text-slate-400'
                            : 'bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/40 text-slate-900 dark:text-slate-200'
                        }`}
                      >
                        <div className="flex justify-between font-semibold text-xs">
                          <span className={n.read ? 'text-slate-700 dark:text-slate-300' : 'text-indigo-600 dark:text-indigo-400'}>
                            {n.title}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">{n.timestamp}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">{n.message}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* User Profile Avatar */}
          <div className="flex items-center gap-2 pl-1 border-l border-slate-200 dark:border-slate-800">
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-8 h-8 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
            />
            <div className="hidden lg:block text-left text-xs">
              <p className="font-semibold text-slate-900 dark:text-white leading-tight truncate max-w-[120px]">
                {currentUser.name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize font-mono">
                {currentUser.role}
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
