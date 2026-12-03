import * as React from 'react';
import { cn } from '@ab/web-kit/lib/utils';
import { controlClass } from './input.helpers';

export const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn(controlClass, className)} {...props} />
  ),
);
Input.displayName = 'Input';
