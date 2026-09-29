import React from 'react';
import { useAuth } from '../auth/useAuth';

export const FacultyLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      <header className="h-16 bg-indigo-950 border-b border-indigo-900/50 px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow-md">
            SU
          </div>
          <div>
            <h1 className="text-sm font-bold text-white">SmartUni.Ai — Faculty Portal</h1>
            <p className="text-[11px] text-indigo-300">Academic & Course Operations</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="text-slate-300">Welcome, <strong>{user?.name}</strong></span>
          <button
            onClick={logout}
            className="px-3 py-1.5 rounded-lg bg-indigo-900/60 hover:bg-indigo-800 text-indigo-200 text-xs font-semibold transition-colors"
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
};
