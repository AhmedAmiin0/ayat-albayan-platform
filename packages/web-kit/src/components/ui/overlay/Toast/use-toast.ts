import { useState } from 'react';
import { useTimeout } from '@ab/web-kit/lib/time/use-timeout';
import type { ToastProps } from './Toast.types';

type ToastTiming = Required<Pick<ToastProps, 'tone' | 'duration'>> & Pick<ToastProps, 'onDismiss'>;

/**
 * The countdown pauses while hovered or while the keyboard focus is inside (so its action can be
 * reached by Tab), and starts again in full when both leave.
 */
export function useToast({ onDismiss, tone, duration }: ToastTiming) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  useTimeout(onDismiss, hovered || focused ? null : duration);
  return {
    error: tone === 'error',
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
  };
}
