import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import {
  Bot,
  Camera,
  Utensils,
  FileText,
  LifeBuoy,
  Clock,
  MapPin,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  CreditCard,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  Sparkles
} from 'lucide-react';

// Reusable smooth number count-up component
const CountUp: React.FC<{
  to: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
}> = ({ to, duration = 1.0, decimals = 0, prefix = '', suffix = '' }) => {
  const shouldReduceMotion = useReducedMotion();
  const [val, setVal] = useState(shouldReduceMotion ? to : 0);

  useEffect(() => {
    if (shouldReduceMotion) {
      setVal(to);
      return;
    }
    let startTime: number | null = null;
    let animationFrameId: number;

    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / (duration * 1000), 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(eased * to);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      } else {
        setVal(to);
      }
    };

    animationFrameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animationFrameId);
  }, [to, duration, shouldReduceMotion]);

  const formatted = val.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

export const StudentDashboard: React.FC = () => {
  const {
    currentUser,
    setActiveTab,
    courses,
    canteenOrders,
    startDemoTour
  } = useApp();

  const shouldReduceMotion = useReducedMotion();
  const currentClass = courses.find(c => c.isCurrentClass) || courses[0];
  const activeCanteenOrder = canteenOrders.find(o => o.status !== 'completed' && o.status !== 'cancelled');

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.06,
      },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 12 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: shouldReduceMotion ? 0.01 : 0.25,
        ease: [0.25, 1, 0.5, 1] as const,
      },
    },
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* 1. PRIMARY HERO CARD: Active Lecture Session & Real-Time Action */}
      <motion.div
        initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 lg:p-7 shadow-sm relative overflow-hidden"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-mono">
                Active Lecture Session
              </span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Attendance Window Open
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
                <span>{currentClass.code}</span>
                <span>•</span>
                <span>Room {currentClass.room}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                {currentClass.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                Conducted by {currentClass.faculty} • <span className="font-mono text-slate-500">{currentClass.startTime} - {currentClass.endTime}</span>
              </p>
            </div>
          </div>

          {/* Primary Action Button (The single clear CTA per screen) */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setActiveTab('smart-attend')}
              className="px-6 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/25 transition-all flex items-center gap-2.5 active:scale-[0.98]"
            >
              <Camera className="w-4 h-4" />
              <span>Verify Geofence & Biometrics</span>
              <ArrowRight className="w-4 h-4 ml-0.5" />
            </button>
            <button
              onClick={() => setActiveTab('campus-ai')}
              className="px-4 py-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 font-semibold text-xs transition-all flex items-center gap-2 active:scale-[0.98]"
            >
              <Bot className="w-4 h-4 text-indigo-500" />
              <span>Ask Robot AI</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* 2. SECONDARY METRICS ROW: Compact, Staggered, Animated Count-Ups */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        {/* Metric 1: Overall Attendance with Contextual Warning Badge Merged */}
        <motion.div
          variants={cardVariants}
          onClick={() => setActiveTab('smart-attend')}
          className="cursor-pointer bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group active:scale-[0.99]"
        >
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Overall Attendance</span>
              <span className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-200 dark:border-emerald-800">
                Above 75%
              </span>
            </div>
            <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono mt-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              <CountUp to={86.4} decimals={1} suffix="%" />
            </div>
          </div>

          {/* Contextual Warning Merged Directly into Card */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">CS604 at 71.9% (Need 3 classes)</span>
            </div>
          </div>
        </motion.div>

        {/* Metric 2: Academic CGPA */}
        <motion.div
          variants={cardVariants}
          onClick={() => setActiveTab('academics')}
          className="cursor-pointer bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group active:scale-[0.99]"
        >
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Cumulative CGPA</span>
              <span className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-semibold border border-indigo-200 dark:border-indigo-800">
                Top 5%
              </span>
            </div>
            <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono mt-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              <CountUp to={8.82} decimals={2} />
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
            <span>138 / 160 Credits Cleared</span>
            <ArrowRight className="w-3 h-3 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </motion.div>

        {/* Metric 3: Fee Balance Due */}
        <motion.div
          variants={cardVariants}
          onClick={() => setActiveTab('fees')}
          className="cursor-pointer bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group active:scale-[0.99]"
        >
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Pending Fees Due</span>
              <span className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 font-semibold border border-amber-200 dark:border-amber-800">
                Due 15 Oct
              </span>
            </div>
            <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono mt-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              <CountUp to={15000} prefix="₹" />
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
            <span>Mid-Term Installment</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-semibold">Pay →</span>
          </div>
        </motion.div>

        {/* Metric 4: Canteen Order & Token */}
        <motion.div
          variants={cardVariants}
          onClick={() => setActiveTab('canteen')}
          className="cursor-pointer bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group active:scale-[0.99]"
        >
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Canteen Pickup</span>
              <span className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700">
                {activeCanteenOrder ? 'Active' : 'Ready'}
              </span>
            </div>
            <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono mt-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              {activeCanteenOrder ? activeCanteenOrder.tokenNumber : 'Order'}
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
            <span className="truncate">
              {activeCanteenOrder ? `Slot: ${activeCanteenOrder.pickupTime}` : 'Pre-order recess snack'}
            </span>
            <ArrowRight className="w-3 h-3 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </motion.div>
      </motion.div>

      {/* 3. SCHEDULE & FAST-ACTION DIGITAL SERVICES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Today's Schedule Timeline (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" />
              Today's Class Schedule
            </h2>
            <button
              onClick={() => setActiveTab('academics')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Full Timetable
            </button>
          </div>

          <div className="space-y-2.5">
            {courses.map((course) => (
              <div
                key={course.id}
                className={`p-3 rounded-xl border text-xs flex items-center justify-between transition-colors ${
                  course.isCurrentClass
                    ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800/80 text-slate-900 dark:text-white font-medium'
                    : 'bg-slate-50/60 dark:bg-slate-950/40 border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                      {course.code}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">{course.name}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                    <span>{course.room}</span>
                    <span>•</span>
                    <span>{course.faculty}</span>
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-xs font-medium text-slate-600 dark:text-slate-400">
                    {course.startTime}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Service Portals Grid (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-500" />
              Unified Campus Digital Services
            </h2>
            <span className="text-xs text-slate-400 font-mono">Zero-Friction Node</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { id: 'campus-ai', title: '3D CampusAI', sub: 'Voice & Gesture Bot', icon: Bot },
              { id: 'smart-attend', title: 'SmartAttend AI', sub: 'Geofence + Biometrics', icon: Camera },
              { id: 'canteen', title: 'Smart Canteen', sub: 'Pickup Token & Menu', icon: Utensils },
              { id: 'certificates', title: 'Digital Credentials', sub: 'QR Verifiable Docs', icon: FileText },
              { id: 'helpdesk', title: 'AI Helpdesk', sub: 'Grievance Resolution', icon: LifeBuoy },
              { id: 'transport', title: 'Transit & Hostel', sub: 'Bus Pass & Room Gate', icon: MapPin },
            ].map((svc) => {
              const Icon = svc.icon;
              return (
                <div
                  key={svc.id}
                  onClick={() => setActiveTab(svc.id)}
                  className="cursor-pointer bg-slate-50/70 hover:bg-slate-100 dark:bg-slate-950/50 dark:hover:bg-slate-950 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-3.5 transition-all flex flex-col justify-between space-y-3 group active:scale-[0.98]"
                >
                  <div className="w-8 h-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {svc.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                      {svc.sub}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
