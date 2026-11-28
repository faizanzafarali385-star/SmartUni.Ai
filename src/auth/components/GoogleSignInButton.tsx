import React from 'react';
import { motion } from 'framer-motion';
import { GoogleIcon } from './GoogleIcon';
import { UserRole } from '../../types';
import { Sparkles, ArrowRight } from 'lucide-react';

interface GoogleSignInButtonProps {
  onClick: () => void;
  role: UserRole;
  disabled?: boolean;
  className?: string;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onClick,
  role,
  disabled = false,
  className = '',
}) => {
  const roleName = role.charAt(0).toUpperCase() + role.slice(1);

  return (
    <motion.button
      type="button"
      whileHover={{ scale: disabled ? 1 : 1.015 }}
      whileTap={{ scale: disabled ? 1 : 0.985 }}
      onClick={onClick}
      disabled={disabled}
      className={`group relative w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm border border-slate-200 shadow-md hover:shadow-lg transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
    >
      <div className="flex items-center gap-3">
        <div className="w-6 h-6 rounded-lg bg-white flex items-center justify-center shrink-0">
          <GoogleIcon className="w-5 h-5" />
        </div>
        <div className="text-left">
          <span className="block font-bold text-slate-900 leading-tight">
            Continue with Google
          </span>
          <span className="text-[10px] text-slate-500 font-normal">
            Sign in or create account as {roleName}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-slate-100 text-slate-600 border border-slate-200">
          Google OAuth
        </span>
        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all" />
      </div>
    </motion.button>
  );
};
