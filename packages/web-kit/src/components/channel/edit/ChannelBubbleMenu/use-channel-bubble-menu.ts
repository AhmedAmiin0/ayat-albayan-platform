import { useRef, useState } from 'react';
import { useDismiss } from '@ab/web-kit/components/ui/overlay/use-dismiss';

export function useChannelBubbleMenu() {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = (focus: boolean) => {
    if (focus) triggerRef.current?.focus();
    setOpen(false);
  };
  useDismiss(boxRef, { open, onDismiss: (how) => close(how === 'escape') });
  return { open, setOpen, boxRef, triggerRef, close };
}
