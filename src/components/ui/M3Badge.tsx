import React from 'react';
import { cn } from '../../lib/utils';

export type M3BadgeTone = 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'neutral';

export interface M3BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: M3BadgeTone;
  dot?: boolean;
}

export const M3Badge: React.FC<M3BadgeProps> = ({
  className,
  tone = 'neutral',
  dot = false,
  children,
  ...props
}) => {
  const tones: Record<M3BadgeTone, string> = {
    primary: 'bg-m3-primary-container text-m3-on-primary-container border-m3-primary/10',
    secondary: 'bg-m3-secondary-container text-m3-on-secondary-container border-m3-secondary/20',
    success: 'bg-m3-success-container text-m3-on-success-container border-m3-success/20',
    warning: 'bg-[#FEF08A] text-[#854D0E] border-[#CA8A04]/20',
    error: 'bg-m3-error-container text-m3-on-error-container border-m3-error/20',
    neutral: 'bg-m3-surface-container-high text-m3-on-surface-variant border-m3-outline-variant/40',
  };

  const dotColors: Record<M3BadgeTone, string> = {
    primary: 'bg-m3-primary',
    secondary: 'bg-m3-secondary',
    success: 'bg-m3-success',
    warning: 'bg-[#CA8A04]',
    error: 'bg-m3-error',
    neutral: 'bg-m3-outline',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-m3-full text-xs font-medium border select-none',
        tones[tone],
        className
      )}
      {...props}
    >
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', dotColors[tone])} />}
      <span>{children}</span>
    </span>
  );
};
