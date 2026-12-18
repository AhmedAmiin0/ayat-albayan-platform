import { forgetSavedBook } from '@ab/client-core/books';
import { forgetSavedMushaf } from '@ab/client-core/mushaf';
import { useEffect } from 'react';
import type { RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import type { BookRoomOptions } from '@ab/web-kit/classroom/room/books/room/room-books.types';
import { webMushafStorage } from '@ab/web-kit/classroom/room/mushaf/mushaf-storage.web.adapter';
import type { MushafRoomOptions } from './room-mushaf.types';

interface EndedInput {
  status: RoomStatus;
  room: string;
  options: MushafRoomOptions | undefined;
  books?: BookRoomOptions | undefined;
}

/**
 * The room was ended for everyone: the leader's saved page and book have no further use. Watched
 * by the call, since the room view (and its stores) is already gone when the closing screen shows.
 */
export function useForgetEndedMushaf({ status, room, options, books }: EndedInput): void {
  const ended = status === 'closed';
  const storage = options?.storage ?? webMushafStorage;
  const bookStorage = books?.storage ?? webMushafStorage;
  useEffect(() => {
    if (!ended) return;
    forgetSavedMushaf({ key: room, storage });
    forgetSavedBook({ key: room, storage: bookStorage });
  }, [ended, room, storage, bookStorage]);
}
