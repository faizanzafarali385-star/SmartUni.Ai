import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import {
  Users, GraduationCap, Building2, FileText, MessageSquareWarning,
  FolderOpen, BarChart3, Server, ArrowRight, ShieldCheck, TrendingUp,
  AlertTriangle, CheckCircle2
} from 'lucide-react';

const QUICK_LINKS = [
  { label: 'Students',     to: '/admin/students',    icon: GraduationCap,         color: 'indigo', stat: '1,590 enrolled' },
  { label: 'Faculty',      to: '/admin/faculty',     icon: Users,                 color: 'violet', stat: '112 staff' },
  { label: 'Departments',  to: '/admin/departments', icon: Building2,             color: 'sky',    stat: '6 departments' },
  { label: 'Examination',  to: '/admin/examination', icon: FileText,              color: 'purple', stat: '5 scheduled' },
  { label: 'Complaints',   to: '/admin/complaints',  icon: MessageSquareWarning,  color: 'rose',   stat: '3 pending' },
  { label: 'Applications', to: '/admin/applications',icon: FolderOpen,            color: 'amber',  stat: '2 awaiting' },
  { label: 'Analytics',    to: '/admin/analytics',   icon: BarChart3,             color: 'emerald',stat: '86.4% campus' },
  { label: 'Campus Ops',   to: '/admin/campus-ops',  icon: Server,                color: 'orange', stat: '4/5 nodes up' },
];

const COLOR_RING: Record<string, string> = {
  indigo:'border-indigo-500/30 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20',
  violet:'border-violet-500/30 bg-violet-500/10 text-violet-400 hover:bg-violet-500/20',
  sky:   'border-sky-500/30    bg-sky-500/10    text-sky-400    hover:bg-sky-500/20',
  purple:'border-purple-500/30 bg-purple-500/10 text-purple-400 hover:bg-purple-500/20',
  rose:  'border-rose-500/30   bg-rose-500/10   text-rose-400   hover:bg-rose-500/20',
  amber: 'border-amber-500/30  bg-amber-500/10  text-amber-400  hover:bg-amber-500/20',
  emerald:'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20',
  orange:'border-orange-500/30 bg-orange-500/10 text-orange-400 hover:bg-orange-500/20',
};

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Welcome */}
      <div className="bg-gradient-to-r from-slate-900 via-amber-950/30 to-slate-900 border border-amber-700/20 rounded-2xl p-6 relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img src={user?.avatar} alt={user?.name}
              className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-500/40 shadow-lg" />
            <div>
              <div className="flex items-center gap-2 mb-1">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wide">Super Administrator</span>
              </div>
              <h1 className="text-xl font-extrabold text-white">Welcome back, {user?.name?.split(' ')[0]}</h1>
              <p className="text-xs text-slate-400 mt-0.5">{user?.department} · {user?.designation}</p>
            </div>
          </div>
          <div className="text-right text-xs text-slate-400">
            <p className="font-mono">Session: 2026-10-02 · 21:00 IST</p>
            <p className="mt-0.5 text-amber-400/70 font-semibold">All systems operational ✓</p>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Campus Attendance', val: '86.4%', sub: '+2.4% vs last week', icon: TrendingUp, color: 'text-emerald-400' },
          { label: 'Pending Complaints', val: '3', sub: '1 critical SLA breach', icon: AlertTriangle, color: 'text-rose-400' },
          { label: 'Biometric Enrolled', val: '1,408', sub: 'of 1,590 students', icon: CheckCircle2, color: 'text-indigo-400' },
          { label: 'Exams Scheduled',    val: '5', sub: 'next: Oct 15 — CS601', icon: FileText,    color: 'text-amber-400' },
        ].map(kpi => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-500 uppercase font-mono">{kpi.label}</span>
                <Icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
              <p className={`text-2xl font-extrabold font-mono tabular-nums ${kpi.color}`}>{kpi.val}</p>
              <p className="text-[11px] text-slate-500">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Quick Nav Grid */}
      <div>
        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Module Navigation</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {QUICK_LINKS.map(link => {
            const Icon = link.icon;
            return (
              <button key={link.to} onClick={() => navigate(link.to)}
                className={`flex flex-col items-start gap-3 p-4 rounded-2xl border transition-all ${COLOR_RING[link.color]}`}
              >
                <Icon className="w-6 h-6" />
                <div className="text-left">
                  <p className="text-xs font-bold text-white">{link.label}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{link.stat}</p>
                </div>
                <ArrowRight className="w-3 h-3 self-end" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
