import { connectBook, createMemoryBookRoom } from '../room';
import { createBookStore, type BookStore } from '../store';
import type { BookSender } from '../model';

let counter = 0;
const nextId = () => {
  counter += 1;
  return `00000000-0000-4000-8000-${counter.toString(16).padStart(12, '0')}`;
};

/** A memory room where each joiner gets a book store already connected to it, in join order. */
export function aBookClassroom(first: readonly BookSender[] = []) {
  const memory = createMemoryBookRoom();
  const stores: BookStore[] = [];
  const offs = new Map<BookStore, () => void>();
  const connect = (store: BookStore, lostForMs = 0) =>
    offs.set(store, connectBook(store, memory.join(store.me, { lostForMs })));
  const join = (who: BookSender): BookStore => {
    const store = createBookStore(who, nextId);
    connect(store);
    stores.push(store);
    return store;
  };
  /** The same viewer drops off the room and comes back on a channel that loses what it sends. */
  const rejoin = (store: BookStore, lostForMs = 0) => {
    offs.get(store)?.();
    memory.leave(store.me.identity);
    connect(store, lostForMs);
  };
  first.forEach(join);
  return { memory, stores, join, rejoin };
}
