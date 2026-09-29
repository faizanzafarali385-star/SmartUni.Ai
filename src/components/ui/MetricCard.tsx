import React, { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Card } from './Card';
import { cn } from '../../lib/utils';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export interface MetricCardProps {
  label: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  trend?: {
    value: number;
    isPositive: boolean;
    label?: string;
  };
  subtitle?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  onClick?: () => void;
  className?: string;
  highlightTone?: 'default' | 'primary' | 'warning' | 'danger' | 'success' | 'ai';
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  trend,
  subtitle,
  icon,
  badge,
  onClick,
  className = '',
  highlightTone = 'default',
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(shouldReduceMotion ? value : 0);

  useEffect(() => {
    if (shouldReduceMotion) {
      setDisplayValue(value);
      return;
    }

    let start = 0;
    let animId: number;
    const duration = 800; // ms
    let startTime: number | null = null;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(start + easeOut * (value - start));

      if (progress < 1) {
        animId = requestAnimationFrame(animate);
      } else {
        setDisplayValue(value);
      }
    };

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [value, shouldReduceMotion]);

  const formattedNumber = displayValue.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <Card
      surface={onClick ? 'interactive' : 'base'}
      padding="md"
      onClick={onClick}
      className={cn('flex flex-col justify-between overflow-hidden', className)}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          {icon && (
            <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {icon}
            </div>
          )}
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </span>
        </div>
        {badge}
      </div>

      <div className="my-1">
        <div className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white tracking-tight">
          <span>{prefix}</span>
          <span>{formattedNumber}</span>
          <span className="text-lg sm:text-xl font-medium ml-0.5 text-slate-500 dark:text-slate-400">
            {suffix}
          </span>
        </div>
      </div>

      {(trend || subtitle) && (
        <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800/80">
          {trend ? (
            <div className="flex items-center gap-1 font-medium">
              {trend.isPositive ? (
                <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  {trend.value}%
                </span>
              ) : trend.value === 0 ? (
                <span className="inline-flex items-center text-slate-500">
                  <Minus className="w-3.5 h-3.5" />
                  0%
                </span>
              ) : (
                <span className="inline-flex items-center text-rose-600 dark:text-rose-400">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  {trend.value}%
                </span>
              )}
              {trend.label && <span className="text-slate-500 dark:text-slate-400 ml-1">{trend.label}</span>}
            </div>
          ) : (
            <span className="truncate">{subtitle}</span>
          )}
        </div>
      )}
    </Card>
  );
};
