import { useState } from 'react';
import { createBookStore, useBookStatus, type BookStore } from '../store';
import type { RoomBook, RoomBookInput } from './room-book.types';
import { useBookSync } from './use-book-sync';

interface Held {
  identity: string | null;
  store: BookStore;
}

const hold = (input: RoomBookInput): Held => ({
  identity: input.identity,
  store: createBookStore(
    { identity: input.identity ?? '', role: input.role },
    undefined,
    input.saved,
  ),
});

/**
 * One book store per LiveKit identity (a rejoin is a new identity, so a new store), on the room
 * while connected, and the books sheet's state; the web room and the phone room alike.
 */
export function useRoomBook(input: RoomBookInput): RoomBook {
  const [held, setHeld] = useState<Held>(() => hold(input));
  const [shown, setShown] = useState(false);
  if (held.identity !== input.identity) setHeld(hold(input));
  const live = held.identity !== null && input.connected;
  useBookSync(held.store, live ? input.port : null);
  const { book } = useBookStatus(held.store);
  return {
    store: held.store,
    live,
    open: live && book !== null,
    sheet: { shown, show: () => setShown(true), hide: () => setShown(false) },
  };
}
