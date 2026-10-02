import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  GraduationCap,
  Sparkles,
  ShieldCheck,
  Bot,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  UserCheck,
  Building2,
  Utensils,
  Lock,
} from 'lucide-react';
import { useAuth } from './useAuth';
import { UserRole } from '../types';
import { SmartUniLogo } from '../components/common/SmartUniLogo';

const ROLE_TAB_CONFIG: Record<
  UserRole,
  { label: string; fieldLabel: string; placeholder: string; helperText: string; icon: React.FC<{ className?: string }> }
> = {
  student: {
    label: 'Student',
    fieldLabel: 'Roll Number / Enrollment ID',
    placeholder: 'e.g. 0827CS221045 or ENR-2022-CSE-0145',
    helperText: 'Enter your official university roll number or student email',
    icon: GraduationCap,
  },
  faculty: {
    label: 'Faculty',
    fieldLabel: 'Faculty ID / Email',
    placeholder: 'e.g. FAC-2026-002 or rajesh.sharma@smartuni.edu.in',
    helperText: 'Enter your institutional faculty ID or official email address',
    icon: UserCheck,
  },
  admin: {
    label: 'Admin',
    fieldLabel: 'Admin ID / Email',
    placeholder: 'e.g. ADM-2026-001 or sunita.verma@smartuni.edu.in',
    helperText: 'Enter your administrator credentials to access governance portals',
    icon: Building2,
  },
  canteen: {
    label: 'Canteen',
    fieldLabel: 'Staff ID',
    placeholder: 'e.g. CAN-2026-001 or ramesh.canteen@smartuni.edu.in',
    helperText: 'Enter your kitchen staff ID or food court account handle',
    icon: Utensils,
  },
};

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, devLogin, devLoginEnabled, isAuthenticated, user } = useAuth();

  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [identifier, setIdentifier] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const nextPath = searchParams.get('next');

  // If already authenticated, redirect to appropriate home
  React.useEffect(() => {
    if (isAuthenticated && user) {
      const redirectMap: Record<UserRole, string> = {
        student: '/',
        faculty: '/faculty',
        admin: '/admin',
        canteen: '/canteen-staff',
      };
      const defaultHome = redirectMap[user.role] || '/';
      navigate(nextPath && nextPath.startsWith('/') ? nextPath : defaultHome, { replace: true });
    }
  }, [isAuthenticated, user, navigate, nextPath]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!identifier.trim()) {
      setErrorMsg(`Please enter your ${ROLE_TAB_CONFIG[selectedRole].fieldLabel}.`);
      return;
    }
    if (!password.trim()) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(identifier, password, selectedRole);
      const redirectMap: Record<UserRole, string> = {
        student: '/',
        faculty: '/faculty',
        admin: '/admin',
        canteen: '/canteen-staff',
      };
      const defaultHome = redirectMap[selectedRole] || '/';
      navigate(nextPath && nextPath.startsWith('/') ? nextPath : defaultHome, { replace: true });
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid credentials or server error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickDemoLogin = async (role: UserRole) => {
    setErrorMsg(null);
    setInfoMsg(null);
    setIsSubmitting(true);
    try {
      await devLogin(role);
      const redirectMap: Record<UserRole, string> = {
        student: '/',
        faculty: '/faculty',
        admin: '/admin',
        canteen: '/canteen-staff',
      };
      navigate(redirectMap[role] || '/', { replace: true });
    } catch (err: any) {
      setErrorMsg(err.message || 'Quick login failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAutoFill = () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (selectedRole === 'student') {
      setIdentifier('0827CS221045');
      setPassword('student123');
    } else if (selectedRole === 'faculty') {
      setIdentifier('FAC-102');
      setPassword('faculty123');
    } else if (selectedRole === 'admin') {
      setIdentifier('ADM-001');
      setPassword('admin123');
    } else if (selectedRole === 'canteen') {
      setIdentifier('CAN-007');
      setPassword('canteen123');
    }
  };

  const currentConfig = ROLE_TAB_CONFIG[selectedRole];

  // ─── Animation Variants ─────────────────────────────────
  const ease = [0.16, 1, 0.3, 1] as [number, number, number, number];

  const staggerContainer = {
    hidden: {},
    show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
  };

  const fadeSlideUp = {
    hidden: { opacity: 0, y: 28 },
    show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } },
  };

  const fadeSlideRight = {
    hidden: { opacity: 0, x: -30 },
    show: { opacity: 1, x: 0, transition: { duration: 0.6, ease } },
  };

  const scaleIn = {
    hidden: { opacity: 0, scale: 0.92 },
    show: { opacity: 1, scale: 1, transition: { duration: 0.5, ease } },
  };

  const featureCardVariant = {
    hidden: { opacity: 0, x: -20, scale: 0.95 },
    show: { opacity: 1, x: 0, scale: 1, transition: { duration: 0.5, ease } },
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white overflow-hidden">
      {/* LEFT: Premium Brand & Value Proposition Panel */}
      <div className="lg:col-span-5 relative overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 p-8 lg:p-12 flex flex-col justify-between border-r border-indigo-900/40">
        {/* Animated Floating Background Orbs */}
        <motion.div
          className="absolute -top-32 -left-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none"
          animate={{
            x: [0, 40, -20, 0],
            y: [0, -30, 20, 0],
            scale: [1, 1.15, 0.95, 1],
          }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute top-1/2 -right-32 w-80 h-80 bg-violet-600/20 rounded-full blur-3xl pointer-events-none"
          animate={{
            x: [0, -30, 20, 0],
            y: [0, 40, -20, 0],
            scale: [1, 0.9, 1.1, 1],
          }}
          transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -bottom-32 left-1/3 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"
          animate={{
            x: [0, 30, -30, 0],
            y: [0, -25, 35, 0],
            scale: [1, 1.1, 0.9, 1],
          }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Animated Grid Overlay */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.03]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }}
        />

        {/* Staggered Left Panel Content */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          className="relative z-10 flex flex-col justify-between h-full"
        >
          {/* Brand Header */}
          <motion.div variants={fadeSlideRight} className="flex items-center justify-between py-4">
            <SmartUniLogo
              variant="full"
              showTagline={true}
              className="h-16 lg:h-20 w-auto"
            />
            {/* Mobile Sign In Jump Button */}
            <button
              onClick={() => document.getElementById('login-form-panel')?.scrollIntoView({ behavior: 'smooth' })}
              className="lg:hidden flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/20 transition-colors"
            >
              Sign In
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </motion.div>

          {/* Hero Narrative */}
          <div className="my-12 space-y-8">
            <div className="space-y-4">
              <motion.div
                variants={fadeSlideUp}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-400/20 text-xs font-semibold text-indigo-300"
              >
                <motion.div
                  animate={{ rotate: [0, 15, -15, 0] }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                </motion.div>
                Unified Institutional Platform
              </motion.div>

              <motion.h1
                variants={fadeSlideUp}
                className="text-3xl lg:text-4xl font-extrabold text-white leading-tight tracking-tight"
              >
                One Login.{' '}
                <motion.span
                  className="bg-gradient-to-r from-indigo-300 via-violet-300 to-cyan-300 bg-clip-text text-transparent"
                  style={{ backgroundSize: '200% 100%' }}
                  animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
                >
                  Four Specialized Portals.
                </motion.span>
              </motion.h1>

              <motion.p
                variants={fadeSlideUp}
                className="text-sm text-slate-300/90 leading-relaxed"
              >
                Experience seamless role-based workflows for Students, Faculty, Administration, and Canteen staff backed by predictive AI intelligence.
              </motion.p>
            </div>

            {/* Value Proposition Items */}
            <div className="space-y-4">
              <motion.div
                variants={featureCardVariant}
                whileHover={{ x: 6, transition: { duration: 0.2 } }}
                className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm cursor-default"
              >
                <motion.div
                  className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400"
                  animate={{ rotate: [0, 5, -5, 0] }}
                  transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <Bot className="w-5 h-5" />
                </motion.div>
                <div>
                  <h4 className="text-sm font-semibold text-white">3D Campus AI Companion</h4>
                  <p className="text-xs text-slate-400">Gemini-powered multimodal tool execution loop & instant assistant.</p>
                </div>
              </motion.div>

              <motion.div
                variants={featureCardVariant}
                whileHover={{ x: 6, transition: { duration: 0.2 } }}
                className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm cursor-default"
              >
                <motion.div
                  className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <ShieldCheck className="w-5 h-5" />
                </motion.div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Verifiable Smart Operations</h4>
                  <p className="text-xs text-slate-400">Biometrics attendance, QR canteen queueing, and verifiable digital degrees.</p>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Footer info */}
          <motion.div
            variants={fadeSlideUp}
            className="pt-6 border-t border-white/10 text-xs text-slate-400 flex items-center justify-between"
          >
            <span>Protected by Enterprise RBAC & RLS</span>
            <motion.span
              className="font-mono text-[10px] text-indigo-400"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            >
              v3.0 Production Ready
            </motion.span>
          </motion.div>
        </motion.div>
      </div>

      {/* RIGHT: Interactive Login Form Panel */}
      <div id="login-form-panel" className="lg:col-span-7 flex flex-col justify-center p-6 sm:p-10 lg:p-16 bg-slate-950 relative overflow-hidden">
        {/* Subtle right-panel background glow */}
        <motion.div
          className="absolute top-1/4 right-1/4 w-[500px] h-[500px] bg-indigo-600/[0.04] rounded-full blur-3xl pointer-events-none"
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          className="max-w-md w-full mx-auto space-y-8 relative z-10"
        >
          {/* Header */}
          <motion.div variants={fadeSlideUp} className="space-y-2 text-center sm:text-left">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Sign in to your portal</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Select your institutional role tab and enter your credentials.
            </p>
          </motion.div>

          {/* Role Selector Segmented Tabs */}
          <motion.div
            variants={scaleIn}
            className="p-1 rounded-2xl bg-slate-900 border border-slate-800 grid grid-cols-4 gap-1 relative"
          >
            {(Object.keys(ROLE_TAB_CONFIG) as UserRole[]).map((r) => {
              const cfg = ROLE_TAB_CONFIG[r];
              const Icon = cfg.icon;
              const isSelected = selectedRole === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setSelectedRole(r);
                    setErrorMsg(null);
                  }}
                  className={`relative flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-semibold transition-all duration-200 z-10 ${
                    isSelected
                      ? 'text-white'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="activeRoleTab"
                      className="absolute inset-0 rounded-xl bg-indigo-600 shadow-md shadow-indigo-600/30"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10"><Icon className="w-4 h-4" /></span>
                  <span className="relative z-10">{cfg.label}</span>
                </button>
              );
            })}
          </motion.div>

          {/* Form Card */}
          <motion.form
            variants={fadeSlideUp}
            onSubmit={handleSubmit}
            className="space-y-5 bg-slate-900/60 p-6 rounded-2xl border border-slate-800 shadow-xl relative overflow-hidden"
          >
            {/* Animated shimmer border overlay */}
            <motion.div
              className="absolute inset-0 rounded-2xl pointer-events-none"
              style={{
                background: 'linear-gradient(90deg, transparent 0%, rgba(99,102,241,0.15) 50%, transparent 100%)',
                backgroundSize: '200% 100%',
              }}
              animate={{ backgroundPosition: ['-100% 0%', '200% 0%'] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
            />

            {/* Error Alert Banner */}
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 relative z-10"
                role="alert"
                aria-live="polite"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="flex-1">{errorMsg}</div>
              </motion.div>
            )}

            {/* Success / Info Alert Banner */}
            {infoMsg && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5 relative z-10"
                role="status"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="flex-1">{infoMsg}</div>
              </motion.div>
            )}

            {/* Sample Credentials Autofill Banner */}
            <div className="p-3 rounded-xl bg-indigo-950/60 border border-indigo-800/60 flex items-center justify-between text-xs relative z-10 shadow-sm">
              <div className="space-y-0.5 pr-2">
                <div className="flex items-center gap-1.5 font-semibold text-indigo-300">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Sample {currentConfig.label} Account</span>
                </div>
                <p className="text-[11px] text-slate-400 font-mono">
                  {selectedRole === 'student' && 'ID: 0827CS221045 • Pass: student123'}
                  {selectedRole === 'faculty' && 'ID: FAC-102 • Pass: faculty123'}
                  {selectedRole === 'admin' && 'ID: ADM-001 • Pass: admin123'}
                  {selectedRole === 'canteen' && 'ID: CAN-007 • Pass: canteen123'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleAutoFill}
                className="px-2.5 py-1.5 rounded-lg bg-indigo-600/40 hover:bg-indigo-600/70 text-indigo-200 border border-indigo-500/40 font-semibold text-xs transition-colors shrink-0 flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3 text-indigo-300" />
                <span>Auto-fill</span>
              </button>
            </div>

            {/* Identifier Field */}
            <motion.div
              className="space-y-2 relative z-10"
              key={`id-${selectedRole}`}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
            >
              <label htmlFor="identifier" className="block text-xs font-medium text-slate-300">
                {currentConfig.fieldLabel} <span className="text-rose-400">*</span>
              </label>
              <input
                id="identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={currentConfig.placeholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
              <p className="text-[11px] text-slate-500">{currentConfig.helperText}</p>
            </motion.div>

            {/* Password Field */}
            <div className="space-y-2 relative z-10">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-xs font-medium text-slate-300">
                  Password <span className="text-rose-400">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setInfoMsg('Password recovery instructions sent to your institutional recovery email.')}
                  className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent pr-10 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between pt-1 relative z-10">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-900"
                />
                <span className="text-xs text-slate-400">Keep me signed in</span>
              </label>
            </div>

            {/* Submit Button */}
            <motion.button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold text-xs sm:text-sm shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 group relative z-10"
              whileHover={{ scale: 1.02, boxShadow: '0 0 30px rgba(99,102,241,0.4)' }}
              whileTap={{ scale: 0.98 }}
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign in as {currentConfig.label}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </motion.button>
          </motion.form>

          {/* Quick Dev Demo Chips (Rendered only when devLoginEnabled) */}
          {devLoginEnabled && (
            <motion.div
              variants={fadeSlideUp}
              className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-900/50 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
                <motion.div
                  animate={{ rotate: [0, -10, 10, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <Lock className="w-3.5 h-3.5 text-indigo-400" />
                </motion.div>
                <span>Quick Demo Role Logins</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Click any chip below to instantly test the portal as that role:
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { role: 'student' as UserRole, label: 'Student Portal', icon: GraduationCap, cardBg: 'bg-indigo-950/60 hover:bg-indigo-900/80 border-indigo-800/80 text-indigo-200', iconColor: 'text-indigo-400' },
                  { role: 'faculty' as UserRole, label: 'Faculty Portal', icon: UserCheck, cardBg: 'bg-emerald-950/60 hover:bg-emerald-900/80 border-emerald-800/80 text-emerald-200', iconColor: 'text-emerald-400' },
                  { role: 'admin' as UserRole, label: 'Admin Portal', icon: Building2, cardBg: 'bg-amber-950/60 hover:bg-amber-900/80 border-amber-800/80 text-amber-200', iconColor: 'text-amber-400' },
                  { role: 'canteen' as UserRole, label: 'Canteen Portal', icon: Utensils, cardBg: 'bg-orange-950/60 hover:bg-orange-900/80 border-orange-800/80 text-orange-200', iconColor: 'text-orange-400' },
                ].map((chip, i) => {
                  const ChipIcon = chip.icon;
                  return (
                    <motion.button
                      key={chip.role}
                      type="button"
                      onClick={() => handleQuickDemoLogin(chip.role)}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.8 + i * 0.1, duration: 0.4, ease: ease as any }}
                      whileHover={{ scale: 1.04, y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${chip.cardBg}`}
                    >
                      <ChipIcon className={`w-4 h-4 ${chip.iconColor}`} />
                      <span>{chip.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
};
