import { useId, useRef } from 'react';
import { pickLayout } from '@ab/web-kit/components/ui/overlay/dialog-classes';
import { useFocusTrap } from '@ab/web-kit/components/ui/overlay/use-focus-trap';
import { useScrollLock } from '@ab/web-kit/components/ui/overlay/use-scroll-lock';
import type { DialogProps } from './Dialog.types';

type DialogFrame = Pick<DialogProps, 'onClose' | 'actions' | 'hint' | 'compact' | 'layout' | 'wide'>;

export function useDialog({ onClose, actions, hint, ...layout }: DialogFrame) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  useFocusTrap(ref, onClose);
  useScrollLock();
  return {
    l: pickLayout(layout),
    ref,
    titleId,
    descId,
    footer: Boolean(actions || hint),
  };
}
