'use client';
import * as React from 'react';
import * as P from '@radix-ui/react-progress';
import { cn } from './cn';

export const Progress = React.forwardRef<
  React.ElementRef<typeof P.Root>,
  React.ComponentPropsWithoutRef<typeof P.Root> & { value: number }
>(({ className, value, ...props }, ref) => (
  <P.Root
    ref={ref}
    className={cn('relative h-2 w-full overflow-hidden rounded-full bg-secondary', className)}
    {...props}
  >
    <P.Indicator
      className="h-full bg-primary transition-transform duration-200 ease-out"
      style={{ transform: `translateX(-${100 - Math.max(0, Math.min(100, value))}%)` }}
    />
  </P.Root>
));
Progress.displayName = 'Progress';
