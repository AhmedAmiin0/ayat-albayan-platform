import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useCloseOnMove } from '@ab/web-kit/components/ui/overlay/use-close-on-move';
import { useDismiss } from '@ab/web-kit/components/ui/overlay/use-dismiss';
import { useFocusOnChange } from '@ab/web-kit/components/ui/overlay/use-focus-on-change';
import type { RowMenuItem } from './RowMenu.types';
import { placeMenu } from './row-menu.helpers';

const dangerLast = (items: readonly RowMenuItem[]): RowMenuItem[] => [
  ...items.filter((i) => !i.danger),
  ...items.filter((i) => i.danger),
];

const KEY_STEP: Readonly<Record<string, (from: number, n: number) => number>> = {
  ArrowDown: (from) => from + 1,
  ArrowUp: (from, n) => from - 1 + n,
  Home: () => 0,
  End: (_from, n) => n - 1,
};

function focusStep(e: KeyboardEvent, from: number, items: (HTMLButtonElement | null)[]) {
  const step = KEY_STEP[e.key];
  if (!step) return;
  e.preventDefault();
  items[step(from, items.length) % items.length]?.focus();
}

function placeFor(button: HTMLButtonElement | null, items: number): CSSProperties | null {
  if (!button) return null;
  const rect = button.getBoundingClientRect();
  // clientWidth leaves the scrollbar out, as a fixed element's `right` does.
  const root = document.documentElement;
  const viewport = { width: root.clientWidth, height: window.innerHeight };
  const rtl = getComputedStyle(button).direction === 'rtl';
  return placeMenu({ rect, viewport, rtl, items });
}

/** Arrow, Home/End, Esc and Tab (docs/26b §2); focus goes back to the button on Esc or a pick. */
export function useRowMenu(items: readonly RowMenuItem[]) {
  const [place, setPlace] = useState<CSSProperties | null>(null);
  const open = place !== null;
  const menuId = useId();
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const show = () => setPlace(placeFor(trigger.current, items.length));
  const close = (focus: boolean) => {
    setPlace(null);
    if (focus) trigger.current?.focus();
  };
  useDismiss(box, { open, onDismiss: (how) => close(how === 'escape') });
  useCloseOnMove(open, () => close(false));
  const first = useRef<HTMLButtonElement | null>(null);
  useFocusOnChange(first, open);
  const setItem = (i: number, el: HTMLButtonElement | null) => {
    refs.current[i] = el;
    if (i === 0) first.current = el;
  };
  const move = (e: KeyboardEvent, from: number) => {
    if (e.key === 'Tab') close(false);
    focusStep(e, from, refs.current);
  };
  const onTriggerKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowDown' || open) return;
    e.preventDefault();
    show();
  };
  const pick = (item: RowMenuItem) => {
    close(true);
    item.onSelect();
  };
  return {
    open,
    place,
    menuId,
    box,
    trigger,
    setItem,
    sorted: dangerLast(items),
    toggle: () => (open ? close(false) : show()),
    onTriggerKey,
    move,
    pick,
  };
}
