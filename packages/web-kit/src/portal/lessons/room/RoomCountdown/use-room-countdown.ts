import { useNow } from '@ab/web-kit/lib/time/use-now';
import { ROOM_TICK_MS } from '@ab/web-kit/portal/lessons/room/room-tick';

export function useRoomCountdown() {
  return { now: useNow(ROOM_TICK_MS) };
}
