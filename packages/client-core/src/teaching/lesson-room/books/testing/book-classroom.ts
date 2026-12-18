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
  const join = (who: BookSender): BookStore => {
    const store = createBookStore(who, nextId);
    connectBook(store, memory.join(who));
    stores.push(store);
    return store;
  };
  first.forEach(join);
  return { memory, stores, join };
}
