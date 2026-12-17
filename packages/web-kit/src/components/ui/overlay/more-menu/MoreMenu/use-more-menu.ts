import { useRef, useState } from 'react';
import { useDismiss } from '@ab/web-kit/components/ui/overlay/use-dismiss';

/**
 * A pick closes the menu through a DOM listener on the panel, not a React handler: React clicks
 * also bubble up from portals an action opened, and those are not picks.
 */
export function useMoreMenu() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => {
    trigger.current?.focus();
    setOpen(false);
  };
  const dismiss = { escape: close, outside: () => setOpen(false) } as const;
  useDismiss(box, { open, onDismiss: (how) => dismiss[how]() });
  const panel = (el: HTMLDivElement | null) => {
    el?.addEventListener('click', close);
    return () => el?.removeEventListener('click', close);
  };
  return { open, box, trigger, panel, toggle: () => setOpen((v) => !v) };
}
