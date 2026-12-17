import { forgetSavedMushaf } from '@ab/client-core/mushaf';
import { useEffect } from 'react';
import type { RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import { webMushafStorage } from '@ab/web-kit/classroom/room/mushaf/mushaf-storage.web.adapter';
import type { MushafRoomOptions } from './room-mushaf.types';

interface EndedInput {
  status: RoomStatus;
  room: string;
  options: MushafRoomOptions | undefined;
}

/**
 * The room was ended for everyone: the leader's saved page has no further use. Watched by the
 * call, since the room view (and its page store) is already gone when the closing screen shows.
 */
export function useForgetEndedMushaf({ status, room, options }: EndedInput): void {
  const ended = status === 'closed';
  const storage = options?.storage ?? webMushafStorage;
  useEffect(() => {
    if (ended) forgetSavedMushaf({ key: room, storage });
  }, [ended, room, storage]);
}
