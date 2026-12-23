import type { BookMessage } from '@ab/shared';
import {
  channelOver,
  connectChannel,
  createMemoryRoom,
  type ChannelPort,
  type MemoryRoom,
  type MushafTransport,
} from '../../mushaf';
import { bookSyncMessages, lacksBook } from '../model';
import type { BookStore } from '../store';
import { BOOK_CODEC } from './book-codec';

/** The shared book's port over a bytes transport (LiveKit web or native, the memory room). */
export const bookRoomOver = (transport: MushafTransport): ChannelPort<BookMessage> =>
  channelOver<BookMessage>(transport, BOOK_CODEC);

/** A memory room on the book topic, for tests. */
export const createMemoryBookRoom = (): MemoryRoom<BookMessage> =>
  createMemoryRoom<BookMessage>(BOOK_CODEC);

/**
 * Puts the book store on the room with docs/73's rules: one leader answers each sync-request and
 * each newcomer, a leader alone pushes its page, a leaver's pointer goes. Returns the disconnect.
 */
export const connectBook = (store: BookStore, port: ChannelPort<BookMessage>): (() => void) =>
  connectChannel<BookMessage>({
    store,
    port,
    snapshot: () => bookSyncMessages(store.state.getState()),
    request: { t: 'sync-request' },
    lacks: (msg, from) => lacksBook(store.state.getState(), { msg, from }),
  });
