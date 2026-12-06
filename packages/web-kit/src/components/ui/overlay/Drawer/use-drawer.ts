import { useId, useRef, type MouseEvent } from 'react';
import { useFocusTrap } from '@ab/web-kit/components/ui/overlay/use-focus-trap';
import { useScrollLock } from '@ab/web-kit/components/ui/overlay/use-scroll-lock';
import type { DrawerProps } from './Drawer.types';

const onScrim = (e: MouseEvent<HTMLDivElement>): boolean => e.target === e.currentTarget;

export function useDrawer(onClose: DrawerProps['onClose']) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useFocusTrap(ref, onClose);
  useScrollLock();
  const onScrimClick = (e: MouseEvent<HTMLDivElement>) => {
    if (onScrim(e)) onClose();
  };
  return { ref, titleId, onScrimClick };
}
