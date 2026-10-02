import React, { useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { useMagnetic, usePrefersReducedMotion } from '../motion/hooks';

interface AuthButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  isSubmitting?: boolean;
  isSuccess?: boolean;
  isError?: boolean;
}

interface Ripple {
  x: number;
  y: number;
  id: number;
}

export const AuthButton: React.FC<AuthButtonProps> = ({
  label,
  isSubmitting = false,
  isSuccess = false,
  isError = false,
  disabled,
  className = '',
  onClick,
  ...props
}) => {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const magnetic = useMagnetic(6);
  const prefersReduced = usePrefersReducedMotion();

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || isSubmitting || isSuccess) return;

    if (!prefersReduced && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const newRipple = { x, y, id: Date.now() };
      setRipples((prev) => [...prev, newRipple]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== newRipple.id));
      }, 600);
    }

    onClick?.(e);
  };

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      magnetic.onMouseMove(e);
    },
    [magnetic]
  );

  return (
    <motion.button
      ref={buttonRef}
      disabled={disabled || isSubmitting || isSuccess}
      onClick={handleClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={magnetic.onMouseLeave}
      style={{
        x: prefersReduced ? 0 : magnetic.x,
        y: prefersReduced ? 0 : magnetic.y,
        background: isError
          ? 'linear-gradient(90deg, #f43f5e 0%, #e11d48 100%)'
          : isSuccess
          ? 'linear-gradient(90deg, #10b981 0%, #059669 100%)'
          : 'linear-gradient(90deg, var(--role-accent, #6366f1) 0%, var(--role-accent2, #8b5cf6) 100%)',
        backgroundSize: '200% 100%',
        boxShadow: isError
          ? '0 0 25px rgba(244,63,94,0.4)'
          : isSuccess
          ? '0 0 25px rgba(16,185,129,0.4)'
          : '0 4px 20px -2px var(--role-glow, rgba(99,102,241,0.35))',
      }}
      animate={
        isError && !prefersReduced
          ? { x: [-6, 6, -4, 4, -2, 2, 0] }
          : undefined
      }
      transition={{ duration: 0.3 }}
      whileHover={prefersReduced || disabled ? undefined : { scale: 1.02 }}
      whileTap={prefersReduced || disabled ? undefined : { scale: 0.98 }}
      className={`relative w-full py-3.5 px-5 rounded-xl text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 overflow-hidden select-none outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-300 ${className}`}
      {...(props as any)}
    >
      {/* Periodic Shine Sweep across button (~6s) */}
      {!prefersReduced && !disabled && (
        <div
          className="absolute inset-0 pointer-events-none -translate-x-full"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.25) 50%, transparent 100%)',
            animation: 'button-shine 6s ease-in-out infinite',
          }}
        />
      )}

      {/* Click Ripples */}
      {ripples.map((rip) => (
        <span
          key={rip.id}
          className="absolute rounded-full bg-white/30 pointer-events-none animate-ripple"
          style={{
            left: rip.x,
            top: rip.y,
            width: 120,
            height: 120,
            transform: 'translate(-50%, -50%)',
          }}
        />
      ))}

      {/* Button Content State Management */}
      <AnimatePresence mode="wait">
        {isSubmitting ? (
          <motion.div
            key="submitting"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="flex items-center gap-2"
          >
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <span>Authenticating...</span>
          </motion.div>
        ) : isSuccess ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2 text-white"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            >
              <Check className="w-5 h-5 stroke-[2.5]" />
            </motion.div>
            <span>Verified</span>
          </motion.div>
        ) : (
          <motion.div
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2"
          >
            <span>{label}</span>
            <motion.div
              animate={{ x: [0, 3, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            >
              <ArrowRight className="w-4 h-4" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  );
};
