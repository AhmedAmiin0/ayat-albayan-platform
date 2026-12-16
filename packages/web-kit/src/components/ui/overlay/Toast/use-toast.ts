import { useState } from 'react';
import { useTimeout } from '@ab/web-kit/lib/time/use-timeout';
import type { ToastProps } from './Toast.types';

type ToastTiming = Required<Pick<ToastProps, 'tone' | 'duration'>> & Pick<ToastProps, 'onDismiss'>;

/** The countdown pauses while hovered and starts again in full when the pointer leaves. */
export function useToast({ onDismiss, tone, duration }: ToastTiming) {
  const [hovered, setHovered] = useState(false);
  useTimeout(onDismiss, hovered ? null : duration);
  return {
    error: tone === 'error',
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
  };
}
