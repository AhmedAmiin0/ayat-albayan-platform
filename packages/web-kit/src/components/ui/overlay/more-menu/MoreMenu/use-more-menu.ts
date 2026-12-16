import { useRef, useState, type MouseEvent } from 'react';
import { useDismiss } from '@ab/web-kit/components/ui/overlay/use-dismiss';

/** Only a click inside the panel's DOM is a pick, since React clicks bubble through portals. */
export function useMoreMenu() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = () => {
    trigger.current?.focus();
    setOpen(false);
  };
  const dismiss = { escape: close, outside: () => setOpen(false) } as const;
  useDismiss(box, { open, onDismiss: (how) => dismiss[how]() });
  const isPick = (target: EventTarget) =>
    target instanceof Node && Boolean(panel.current?.contains(target));
  const onPanelClick = (e: MouseEvent<HTMLDivElement>) => {
    if (isPick(e.target)) close();
  };
  return { open, box, trigger, panel, toggle: () => setOpen((v) => !v), onPanelClick };
}
