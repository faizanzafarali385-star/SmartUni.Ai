import React from 'react';
import { useAuth } from '../auth/useAuth';

export const CanteenLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <header className="h-16 bg-orange-950/40 border-b border-orange-900/50 px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-orange-500 text-white flex items-center justify-center font-bold text-xs shadow-md shadow-orange-500/20">
            KOT
          </div>
          <div>
            <h1 className="text-sm font-bold text-white">SmartUni.Ai — Canteen & Food Court Portal</h1>
            <p className="text-[11px] text-orange-400">Kitchen Operations & Queue Terminal</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="text-slate-300">Staff: <strong>{user?.name}</strong></span>
          <button
            onClick={logout}
            className="px-3 py-1.5 rounded-lg bg-orange-900/40 hover:bg-orange-900/70 text-orange-200 text-xs font-semibold transition-colors"
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
};
