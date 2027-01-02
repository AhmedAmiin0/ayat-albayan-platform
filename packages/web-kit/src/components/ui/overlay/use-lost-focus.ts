import { useEffect, useRef, type RefObject } from 'react';

const isGone = (element: Element): boolean => element === document.body || !element.isConnected;

/**
 * A dialog gives the focus back to what opened it. When that leaves the page with the change (a
 * deleted row, a button of a state that is over), at once or when the list is read again, the
 * focus would fall to <body>, so `ref` takes it: give it tabIndex={-1} and a name. The same for a
 * button that is switched off while its answer is on the way: `open` is that wait.
 */
export function useLostFocus(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  options?: FocusOptions,
): void {
  const givenTo = useRef<Element | null>(null);
  useEffect(() => {
    if (!open) return undefined;
    return () => {
      givenTo.current = document.activeElement;
    };
  }, [open]);
  // After every render, since the opener may leave in a later one than the dialog.
  useEffect(() => {
    if (givenTo.current === null || !isGone(givenTo.current)) return;
    givenTo.current = null;
    if (document.activeElement === document.body) ref.current?.focus(options);
  });
}
