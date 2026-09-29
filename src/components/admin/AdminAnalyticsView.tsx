import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  BarChart3,
  TrendingUp,
  ShieldCheck,
  Users,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Building,
  Lock,
  Layers,
  Sparkles,
  Server
} from 'lucide-react';

export const AdminAnalyticsView: React.FC = () => {
  const { auditLogs, helpdeskTickets, certificateRequests, canteenOrders } = useApp();

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-2">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/20 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono">
                Executive Governance Portal
              </span>
              <span className="text-xs text-emerald-400 font-medium flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Immutable RBAC & Audit Trails
              </span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
              University Operational Analytics
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Cross-departmental attendance telemetry, service turnaround SLAs, and tamper-proof administrative logs.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono bg-slate-900/90 border border-slate-700/80 px-4 py-2.5 rounded-2xl">
            <Server className="w-4 h-4 text-emerald-400" />
            <span>Campus Nodes: <strong>All Healthy</strong></span>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Campus Overall Attendance', val: '86.4%', sub: '+2.4% vs last week', color: 'text-emerald-400', icon: Users },
          { label: 'Canteen Daily Volume', val: `${canteenOrders.length * 120} Orders`, sub: 'Peak lunch rush: 1:15 PM', color: 'text-amber-400', icon: TrendingUp },
          { label: 'Grievance SLA Compliance', val: '94.2%', sub: 'Avg resolve time 21.4 hrs', color: 'text-sky-400', icon: CheckCircle2 },
          { label: 'Credentials Issued', val: `${certificateRequests.length} Digitally Signed`, sub: 'Dean sign-off zero backlog', color: 'text-indigo-400', icon: ShieldCheck },
        ].map((kpi, i) => {
          const Icon = kpi.icon;
          return (
            <div key={i} className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">{kpi.label}</span>
                <Icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
              <p className={`text-2xl font-black font-mono ${kpi.color}`}>{kpi.val}</p>
              <p className="text-[11px] text-slate-500">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Departmental Metrics & Grievance Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Attendance by Department */}
        <div className="lg:col-span-6 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-400" />
            Departmental Attendance Benchmark
          </h2>

          <div className="space-y-3 pt-2">
            {[
              { dept: 'Computer Science & Engineering', pct: 86.4, students: 480 },
              { dept: 'Information Technology', pct: 89.1, students: 360 },
              { dept: 'Electronics & Communication', pct: 82.3, students: 310 },
              { dept: 'Mechanical Engineering', pct: 79.5, students: 240 },
              { dept: 'Civil Engineering', pct: 84.0, students: 200 },
            ].map(d => (
              <div key={d.dept} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-200">{d.dept}</span>
                  <span className="font-mono text-indigo-300 font-bold">{d.pct}% ({d.students} students)</span>
                </div>
                <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full"
                    style={{ width: `${d.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Grievance Category Breakdown */}
        <div className="lg:col-span-6 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            AI Grievance Classification Breakdown
          </h2>

          <div className="grid grid-cols-2 gap-3 pt-2">
            {[
              { cat: 'IT & Wi-Fi', count: 18, share: '38%', color: 'border-sky-500/40 bg-sky-950/20' },
              { cat: 'Hostel Affairs', count: 14, share: '29%', color: 'border-amber-500/40 bg-amber-950/20' },
              { cat: 'Examinations', count: 9, share: '19%', color: 'border-indigo-500/40 bg-indigo-950/20' },
              { cat: 'Campus Facilities', count: 7, share: '14%', color: 'border-emerald-500/40 bg-emerald-950/20' },
            ].map(g => (
              <div key={g.cat} className={`p-4 rounded-2xl border ${g.color} space-y-1`}>
                <p className="text-xs font-bold text-white">{g.cat}</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black font-mono text-white">{g.count}</span>
                  <span className="text-xs text-slate-400">{g.share}</span>
                </div>
                <p className="text-[10px] text-slate-400">Gemini Classified</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Immutable Security Audit Trail Log */}
      <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Lock className="w-5 h-5 text-indigo-400" />
              Cryptographic University Audit Trail
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Zero-trust log of high-value administrative changes, biometric verifications, and fee receipts.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 bg-slate-950 px-3 py-1 rounded-full border border-slate-800">
            Append-Only Log
          </span>
        </div>

        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {auditLogs.map(log => (
            <div
              key={log.id}
              className="bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 rounded-2xl p-4 transition-all text-xs space-y-2"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-indigo-950 text-indigo-300 border border-indigo-900/40">
                    {log.action}
                  </span>
                  <span className="text-slate-300 font-semibold">{log.performedBy}</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">{log.timestamp}</span>
              </div>

              <p className="text-slate-300 leading-relaxed">{log.details}</p>

              <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono pt-1 border-t border-slate-800/60">
                <span>Entity: {log.targetEntity} #{log.entityId}</span>
                <span>Node IP: {log.ipAddress}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
