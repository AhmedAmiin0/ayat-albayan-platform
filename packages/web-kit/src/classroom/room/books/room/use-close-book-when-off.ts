import type { BookStore } from '@ab/client-core/books';
import { useEffect } from 'react';

interface OffInput {
  store: BookStore;
  /** This viewer leads, is in the room and has a book shared. */
  sharing: boolean;
  enabled: boolean;
}

/**
 * The switch is off (turned off mid-lesson to pull a book, or a reload brought a saved book back):
 * the leader's book controls are gone, so it closes the shared book for everyone.
 */
export function useCloseBookWhenOff({ store, sharing, enabled }: OffInput): void {
  const close = sharing && !enabled;
  useEffect(() => {
    if (close) store.close();
  }, [close, store]);
}
