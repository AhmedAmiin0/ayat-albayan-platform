import { type RefObject, useEffect } from 'react';

const keepFocus = (e: MouseEvent) => e.preventDefault();

/** After «/» the box drives the list, so a press in the panel keeps the box focused. */
export function useKeepFocus(ref: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    const home = ref.current;
    if (!active || !home) return undefined;
    home.addEventListener('mousedown', keepFocus);
    return () => home.removeEventListener('mousedown', keepFocus);
  }, [ref, active]);
}
