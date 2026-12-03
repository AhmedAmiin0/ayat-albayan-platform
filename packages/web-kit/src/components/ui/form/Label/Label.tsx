import * as LabelPrimitive from '@radix-ui/react-label';
import * as React from 'react';
import { cn } from '@ab/web-kit/lib/utils';

export const Label = React.forwardRef<
  React.ComponentRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>
>(({ className, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn('text-xs font-semibold text-ink-2', className)}
    {...props}
  />
));
Label.displayName = 'Label';
