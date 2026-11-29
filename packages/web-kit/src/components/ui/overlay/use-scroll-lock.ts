import { useEffect } from 'react';

/** Holds the page still behind an open overlay; the page's own overflow comes back on close. */
export function useScrollLock(): void {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
}
