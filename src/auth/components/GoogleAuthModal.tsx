import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Plus,
  Check,
  User,
  GraduationCap,
  Briefcase,
  ShieldAlert,
  Utensils,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { GoogleIcon } from './GoogleIcon';
import { UserRole } from '../../types';

interface GoogleAccountPreset {
  id: string;
  name: string;
  email: string;
  avatar: string;
  defaultRole: UserRole;
  badge: string;
  isSaved?: boolean;
}

const SAVED_GOOGLE_ACCOUNTS_KEY = 'smartuni_saved_google_accounts';

function loadSavedGoogleAccounts(): GoogleAccountPreset[] {
  try {
    const raw = localStorage.getItem(SAVED_GOOGLE_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((acc) => acc && acc.email && acc.name)
      .map((acc) => ({
        id: acc.id || `g-saved-${acc.email}`,
        name: acc.name,
        email: acc.email,
        avatar: acc.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(acc.name)}`,
        defaultRole: acc.defaultRole || 'student',
        badge: acc.badge || 'Saved Account',
        isSaved: true,
      }));
  } catch {
    return [];
  }
}

const DEFAULT_GOOGLE_ACCOUNTS: GoogleAccountPreset[] = [
  {
    id: 'g-acc-1',
    name: 'Faizan Ali',
    email: 'faizan.ali.cs@gmail.com',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    defaultRole: 'student',
    badge: 'Student Account',
  },
  {
    id: 'g-acc-2',
    name: 'Prof. Rajesh Sharma',
    email: 'rajesh.sharma.faculty@gmail.com',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
    defaultRole: 'faculty',
    badge: 'Faculty Member',
  },
  {
    id: 'g-acc-3',
    name: 'Sunita Verma',
    email: 'sunita.verma.admin@gmail.com',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200',
    defaultRole: 'admin',
    badge: 'Campus Admin',
  },
  {
    id: 'g-acc-4',
    name: 'Ramesh Kumar',
    email: 'ramesh.canteen.staff@gmail.com',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=200',
    defaultRole: 'canteen',
    badge: 'Canteen Staff',
  },
];

interface GoogleAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRole: UserRole;
  onSelectAccount: (account: {
    email: string;
    name: string;
    picture?: string;
    role: UserRole;
    credential?: string;
  }) => Promise<void>;
  isSubmitting?: boolean;
}

export const GoogleAuthModal: React.FC<GoogleAuthModalProps> = ({
  isOpen,
  onClose,
  selectedRole,
  onSelectAccount,
  isSubmitting = false,
}) => {
  const [activeRole, setActiveRole] = useState<UserRole>(selectedRole);
  const [savedAccounts, setSavedAccounts] = useState<GoogleAccountPreset[]>(() => loadSavedGoogleAccounts());
  const [selectedAccId, setSelectedAccId] = useState<string>(() => {
    const saved = loadSavedGoogleAccounts();
    return saved[0]?.id || 'g-acc-1';
  });
  const [isCustomAccount, setIsCustomAccount] = useState<boolean>(false);
  const [customName, setCustomName] = useState<string>('');
  const [customEmail, setCustomEmail] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const googleBtnContainerRef = useRef<HTMLDivElement>(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  const allAccounts: GoogleAccountPreset[] = React.useMemo(() => {
    const seen = new Set<string>();
    const combined: GoogleAccountPreset[] = [];
    for (const acc of [...savedAccounts, ...DEFAULT_GOOGLE_ACCOUNTS]) {
      const key = acc.email.toLowerCase().trim();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(acc);
      }
    }
    return combined;
  }, [savedAccounts]);

  // Sync role and saved accounts when opened
  useEffect(() => {
    if (isOpen) {
      const latestSaved = loadSavedGoogleAccounts();
      setSavedAccounts(latestSaved);
      if (latestSaved.length > 0) {
        setSelectedAccId(latestSaved[0].id);
        setIsCustomAccount(false);
      }
      setActiveRole(selectedRole);
      setError(null);
    }
  }, [isOpen, selectedRole]);

  const handleRemoveSavedAccount = (e: React.MouseEvent, email: string) => {
    e.stopPropagation();
    const normalized = email.toLowerCase().trim();
    const updated = savedAccounts.filter((acc) => acc.email.toLowerCase().trim() !== normalized);
    setSavedAccounts(updated);
    try {
      localStorage.setItem(SAVED_GOOGLE_ACCOUNTS_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    if (selectedAccId === `g-saved-${normalized}`) {
      setSelectedAccId(updated[0]?.id || 'g-acc-1');
    }
  };

  // Initialize official Google Identity Services button if Client ID exists
  useEffect(() => {
    if (!isOpen || !googleClientId) return;

    const initializeGis = () => {
      const g = (window as any).google;
      if (!g?.accounts?.id || !googleBtnContainerRef.current) return;

      try {
        g.accounts.id.initialize({
          client_id: googleClientId,
          callback: (response: any) => {
            if (response.credential) {
              onSelectAccount({
                credential: response.credential,
                email: '',
                name: '',
                role: activeRole,
              });
            }
          },
        });

        g.accounts.id.renderButton(googleBtnContainerRef.current, {
          theme: 'filled_black',
          size: 'large',
          width: '100%',
          text: 'continue_with',
          shape: 'pill',
        });
      } catch (err) {
        console.warn('Google Identity Services init warning:', err);
      }
    };

    if (!(window as any).google?.accounts?.id) {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = initializeGis;
      document.head.appendChild(script);
    } else {
      initializeGis();
    }
  }, [isOpen, googleClientId, activeRole, onSelectAccount]);

  const handleContinue = async () => {
    setError(null);
    if (isCustomAccount) {
      if (!customName.trim()) {
        setError('Please enter your full name');
        return;
      }
      if (!customEmail.trim() || !customEmail.includes('@')) {
        setError('Please enter a valid Google email address');
        return;
      }
      await onSelectAccount({
        name: customName.trim(),
        email: customEmail.trim().toLowerCase(),
        role: activeRole,
        picture: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(customName.trim())}`,
      });
    } else {
      const chosen = allAccounts.find((a) => a.id === selectedAccId);
      if (chosen) {
        await onSelectAccount({
          name: chosen.name,
          email: chosen.email,
          picture: chosen.avatar,
          role: activeRole,
        });
      }
    }
  };

  const rolesList: { id: UserRole; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'student', label: 'Student', icon: GraduationCap },
    { id: 'faculty', label: 'Faculty', icon: Briefcase },
    { id: 'admin', label: 'Admin', icon: ShieldAlert },
    { id: 'canteen', label: 'Canteen', icon: Utensils },
  ];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 14 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden text-slate-100"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header Bar */}
          <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center shadow-sm">
                <GoogleIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-tight">Sign in with Google</h3>
                <p className="text-[11px] text-slate-400">Choose an account to continue to SmartUni.Ai</p>
              </div>
            </div>
            <button
              onClick={onClose}
              disabled={isSubmitting}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
            {/* Role Selection Tabs */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
                Select Your Campus Role
              </label>
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-950/70 border border-slate-800/80 rounded-xl">
                {rolesList.map((r) => {
                  const Icon = r.icon;
                  const isActive = activeRole === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setActiveRole(r.id)}
                      className={`flex flex-col items-center justify-center py-2 px-1 rounded-lg text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                      }`}
                    >
                      <Icon className="w-4 h-4 mb-1" />
                      <span className="text-[10px]">{r.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Official GIS Button container (if Client ID present) */}
            {googleClientId && (
              <div className="space-y-2">
                <div ref={googleBtnContainerRef} className="w-full flex justify-center min-h-[44px]" />
                <div className="relative flex items-center justify-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-800" />
                  </div>
                  <span className="relative px-3 bg-slate-900 text-[10px] font-mono uppercase tracking-wider text-slate-500">
                    Or select pre-verified account
                  </span>
                </div>
              </div>
            )}

            {/* Google Accounts List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
                  Google Account
                </span>
                <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Fast OAuth Sign-in
                </span>
              </div>

              <div className="space-y-2">
                {allAccounts.map((acc) => {
                  const isSelected = !isCustomAccount && selectedAccId === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        setIsCustomAccount(false);
                        setSelectedAccId(acc.id);
                        setActiveRole(acc.defaultRole);
                      }}
                      className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition-all ${
                        isSelected
                          ? 'bg-indigo-950/40 border-indigo-500/60 shadow-md shadow-indigo-950/50'
                          : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-950/80'
                      }`}
                    >
                      <img
                        src={acc.avatar}
                        alt={acc.name}
                        className="w-10 h-10 rounded-full object-cover border border-slate-700 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-white truncate">{acc.name}</p>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono ${
                            acc.isSaved
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-slate-800 text-slate-300'
                          }`}>
                            {acc.isSaved ? `Saved • ${acc.badge}` : acc.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate font-mono mt-0.5">{acc.email}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {acc.isSaved && (
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => handleRemoveSavedAccount(e, acc.email)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                handleRemoveSavedAccount(e as unknown as React.MouseEvent, acc.email);
                              }
                            }}
                            title="Remove saved account"
                            className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800/80 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </span>
                        )}
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${
                            isSelected ? 'bg-indigo-600 border-indigo-500 text-white' : 'border-slate-700 bg-slate-900'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3" />}
                        </div>
                      </div>
                    </button>
                  );
                })}

                {/* Custom Google Account Option */}
                <button
                  type="button"
                  onClick={() => setIsCustomAccount(true)}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition-all ${
                    isCustomAccount
                      ? 'bg-indigo-950/40 border-indigo-500/60 shadow-md shadow-indigo-950/50'
                      : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-950/80'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0">
                    <Plus className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-white">Use another Google account</p>
                    <p className="text-[11px] text-slate-400">Sign in or register with any Google email</p>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${
                      isCustomAccount ? 'bg-indigo-600 border-indigo-500 text-white' : 'border-slate-700 bg-slate-900'
                    }`}
                  >
                    {isCustomAccount && <Check className="w-3 h-3" />}
                  </div>
                </button>
              </div>

              {/* Custom Input Fields if "Use another Google account" is selected */}
              <AnimatePresence>
                {isCustomAccount && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-3"
                  >
                    <div>
                      <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                        Your Full Name
                      </label>
                      <input
                        type="text"
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        placeholder="e.g. Alex Johnson"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                        Google Email Address
                      </label>
                      <input
                        type="email"
                        value={customEmail}
                        onChange={(e) => setCustomEmail(e.target.value)}
                        placeholder="e.g. alex.johnson@gmail.com"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {error}
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="flex-1 py-2.5 rounded-xl border border-slate-800 text-slate-300 hover:bg-slate-800 text-xs font-semibold transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleContinue}
                disabled={isSubmitting}
                className="flex-[2] py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing in…</span>
                  </>
                ) : (
                  <>
                    <span>Continue as {activeRole.charAt(0).toUpperCase() + activeRole.slice(1)}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
