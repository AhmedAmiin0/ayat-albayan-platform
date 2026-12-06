import { useEffect } from 'react';

/** Stops the page behind a modal from scrolling; the value found is restored on unmount. */
export function useScrollLock(): void {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
}
