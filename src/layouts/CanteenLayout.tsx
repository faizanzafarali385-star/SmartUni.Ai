import React from 'react';
import { useAuth } from '../auth/useAuth';
import { SmartUniLogo } from '../components/common/SmartUniLogo';

export const CanteenLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <header className="h-16 bg-orange-950/40 border-b border-orange-900/50 px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <SmartUniLogo variant="full" showTagline={false} className="h-8 w-auto max-w-[155px]" />
          <div className="h-6 w-[1px] bg-orange-800/60" />
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-500/20 text-orange-400 border border-orange-500/30">
              KOT Terminal
            </span>
            <span className="text-xs text-slate-300 font-medium hidden sm:inline">Canteen & Food Court</span>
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
