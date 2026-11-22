import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';

export type M3ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'elevated' | 'danger';
export type M3ButtonSize = 'sm' | 'md' | 'lg';

export interface M3ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: M3ButtonVariant;
  size?: M3ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const M3Button = React.forwardRef<HTMLButtonElement, M3ButtonProps>(
  (
    {
      className,
      variant = 'filled',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'relative inline-flex items-center justify-center font-medium select-none overflow-hidden transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-40 disabled:pointer-events-none rounded-m3-full cursor-pointer tracking-wide';

    const variants: Record<M3ButtonVariant, string> = {
      filled:
        'bg-m3-primary text-m3-on-primary hover:bg-[#243769] active:bg-[#121c38] shadow-m3-elevation-1 hover:shadow-m3-elevation-2 focus-visible:ring-m3-primary',
      tonal:
        'bg-m3-primary-container text-m3-on-primary-container hover:bg-[#d4def5] active:bg-[#c2d0f0] focus-visible:ring-m3-primary',
      elevated:
        'bg-m3-surface-container-lowest text-m3-primary shadow-m3-elevation-1 hover:shadow-m3-elevation-2 active:bg-m3-surface-container-high focus-visible:ring-m3-primary',
      outlined:
        'border border-m3-outline text-m3-primary bg-transparent hover:bg-m3-surface-container-low active:bg-m3-surface-container focus-visible:ring-m3-primary',
      text:
        'bg-transparent text-m3-primary hover:bg-m3-surface-container-low active:bg-m3-surface-container focus-visible:ring-m3-primary',
      danger:
        'bg-m3-error text-m3-on-error hover:bg-[#9e1515] active:bg-[#7d1010] shadow-m3-elevation-1 hover:shadow-m3-elevation-2 focus-visible:ring-m3-error',
    };

    const sizes: Record<M3ButtonSize, string> = {
      sm: 'text-xs h-8 px-3.5 gap-1.5',
      md: 'text-sm h-10 px-5 gap-2',
      lg: 'text-base h-12 px-6 gap-2.5 font-semibold',
    };

    return (
      <motion.button
        ref={ref}
        whileTap={{ scale: disabled || isLoading ? 1 : 0.98 }}
        whileHover={{ y: disabled || isLoading ? 0 : -1 }}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        disabled={disabled || isLoading}
        {...(props as unknown as HTMLMotionProps<'button'>)}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
        ) : (
          leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!isLoading && rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
      </motion.button>
    );
  }
);

M3Button.displayName = 'M3Button';
