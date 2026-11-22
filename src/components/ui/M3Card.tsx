import React from 'react';
import { cn } from '../../lib/utils';

export type M3CardVariant = 'elevated' | 'filled' | 'outlined';

export interface M3CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: M3CardVariant;
  interactive?: boolean;
}

export const M3Card = React.forwardRef<HTMLDivElement, M3CardProps>(
  ({ className, variant = 'elevated', interactive = false, children, ...props }, ref) => {
    const baseStyles = 'rounded-m3-lg transition-all duration-200 overflow-hidden';

    const variants: Record<M3CardVariant, string> = {
      elevated:
        'bg-m3-surface-container-lowest text-m3-on-surface shadow-m3-elevation-1 border border-m3-outline-variant/30',
      filled:
        'bg-m3-surface-container-low text-m3-on-surface border-0',
      outlined:
        'bg-m3-surface-container-lowest text-m3-on-surface border border-m3-outline-variant',
    };

    const interactiveStyles = interactive
      ? 'hover:shadow-m3-elevation-2 hover:bg-m3-surface-container-high/40 cursor-pointer active:scale-[0.99]'
      : '';

    return (
      <div
        ref={ref}
        className={cn(baseStyles, variants[variant], interactiveStyles, className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

M3Card.displayName = 'M3Card';

export const M3CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => (
  <div className={cn('p-5 pb-3 flex items-center justify-between gap-4', className)} {...props}>
    {children}
  </div>
);

export const M3CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  className,
  children,
  ...props
}) => (
  <h3 className={cn('text-base font-semibold text-m3-on-surface tracking-tight', className)} {...props}>
    {children}
  </h3>
);

export const M3CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => (
  <div className={cn('p-5 pt-0', className)} {...props}>
    {children}
  </div>
);

export const M3CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => (
  <div className={cn('p-5 pt-3 bg-m3-surface-container-lowest/60 border-t border-m3-outline-variant/30 flex items-center justify-between', className)} {...props}>
    {children}
  </div>
);
