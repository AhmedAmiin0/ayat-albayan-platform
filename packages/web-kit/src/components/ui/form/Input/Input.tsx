import type * as React from 'react';
import { cn } from '@ab/web-kit/lib/utils';
import { controlClass } from './input.helpers';

export function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return <input className={cn(controlClass, className)} {...props} />;
}
