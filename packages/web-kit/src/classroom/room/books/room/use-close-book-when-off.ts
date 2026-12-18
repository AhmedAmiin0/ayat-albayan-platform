import type { BookStore } from '@ab/client-core/books';
import { isLeader } from '@ab/client-core/mushaf';
import { useEffect } from 'react';

interface OffInput {
  store: BookStore;
  /** This viewer is in the room and a book is on its stage. */
  showing: boolean;
  enabled: boolean;
  /** The switch is the server's value, not the default while the settings load. */
  known?: boolean | undefined;
}

/**
 * The switch is off (turned off mid-lesson to pull a book, or a reload brought a saved book back):
 * the leader's book controls are gone, so it closes the shared book for everyone.
 */
export function useCloseBookWhenOff({ store, showing, enabled, known = true }: OffInput): void {
  const close = showing && isLeader(store.me.role) && known && !enabled;
  useEffect(() => {
    if (close) store.close();
  }, [close, store]);
}
