import React from 'react';
import { useAuth } from '../auth/useAuth';

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <header className="h-16 bg-slate-900 border-b border-slate-800 px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center font-bold text-xs shadow-md">
            ADM
          </div>
          <div>
            <h1 className="text-sm font-bold text-white">SmartUni.Ai — Governance & Admin Control Room</h1>
            <p className="text-[11px] text-amber-400/80">System Oversight & Analytics</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="text-slate-300">Administrator: <strong>{user?.name}</strong></span>
          <button
            onClick={logout}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
};
