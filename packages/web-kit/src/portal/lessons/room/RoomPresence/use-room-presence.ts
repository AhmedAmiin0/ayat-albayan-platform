import { liveRoom } from '@ab/client-core';
import { useNow } from '@ab/web-kit/lib/time/use-now';
import { ROOM_TICK_MS } from '@ab/web-kit/portal/lessons/room/room-tick';
import type { Props } from './RoomPresence.types';

export function useRoomPresence({ lesson }: Props) {
  return { live: liveRoom(lesson, useNow(ROOM_TICK_MS)) };
}
