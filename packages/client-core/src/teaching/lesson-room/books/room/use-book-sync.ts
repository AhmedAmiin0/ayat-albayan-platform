import type { BookMessage } from '@ab/shared';
import { useEffect } from 'react';
import type { ChannelPort } from '../../mushaf';
import type { BookStore } from '../store';
import { connectBook } from './book-room';

/** Keeps the book store on the room while both exist; `null` while the room is not connected. */
export function useBookSync(store: BookStore, port: ChannelPort<BookMessage> | null): void {
  useEffect(() => (port ? connectBook(store, port) : undefined), [store, port]);
}
