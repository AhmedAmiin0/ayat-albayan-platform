import * as React from 'react';
import { cn } from '@ab/web-kit/lib/utils';
import type { IconButtonProps } from './IconButton.types';
import { iconButtonClass } from './icon-button.helpers';

/** Neutral icon button (row actions, dialog close, logout). Always visible, never hover-only. */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ label, className, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      className={cn(iconButtonClass, 'disabled:cursor-not-allowed disabled:opacity-45', className)}
      {...props}
    />
  ),
);
IconButton.displayName = 'IconButton';
