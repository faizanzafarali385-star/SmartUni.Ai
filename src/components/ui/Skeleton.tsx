import React from 'react';
import { cn } from '../../lib/utils';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'rect' | 'circle' | 'text';
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className,
  variant = 'rect',
  ...props
}) => {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'bg-slate-200/80 dark:bg-slate-800/80 animate-pulse transition-opacity',
        variant === 'circle' && 'rounded-full',
        variant === 'text' && 'h-4 w-full rounded',
        variant === 'rect' && 'rounded-xl',
        className
      )}
      {...props}
    />
  );
};
