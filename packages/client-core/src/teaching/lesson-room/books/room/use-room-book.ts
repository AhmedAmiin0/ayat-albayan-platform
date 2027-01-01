import { useState } from 'react';
import { createBookStore, useBookStatus, type BookStore } from '../store';
import type { RoomBook, RoomBookInput, Shown } from './room-book.types';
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

function useShown(): Shown {
  const [shown, setShown] = useState(false);
  // The same functions on every render, so a timer that hides it does not start over.
  const [turns] = useState(() => ({ show: () => setShown(true), hide: () => setShown(false) }));
  return { shown, ...turns };
}

/** Known in the room and still in it, a moment of reconnecting included. */
const onStage = (held: Held, input: RoomBookInput): boolean =>
  held.identity !== null && (input.present ?? input.connected);

/**
 * One book store per LiveKit identity (a rejoin is a new identity, so a new store), on the room
 * while connected, and the books sheet's state; the web room and the phone room alike.
 */
export function useRoomBook(input: RoomBookInput): RoomBook {
  const [held, setHeld] = useState<Held>(() => hold(input));
  const [sheet, refused] = [useShown(), useShown()];
  if (held.identity !== input.identity) setHeld(hold(input));
  const live = held.identity !== null && input.connected;
  useBookSync(held.store, live ? input.port : null);
  const { book } = useBookStatus(held.store);
  return {
    store: held.store,
    live,
    open: onStage(held, input) && book !== null,
    sheet,
    refused,
  };
}
