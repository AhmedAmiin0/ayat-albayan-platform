import type { RoomEventName } from '@ab/schedule';
import { useEffect, useEffectEvent, useState } from 'react';
import type { RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import { reportRoomEvent } from '@ab/web-kit/classroom/room/livekit/room-events';
import { holdScreen } from './hold-screen';
import type { ScreenAwake, ScreenAwakeInput } from './screen-awake.types';

const HOLDING: ReadonlySet<RoomStatus> = new Set<RoomStatus>(['connected', 'reconnecting']);
const holds = (status: RoomStatus): boolean => HOLDING.has(status);

/**
 * A phone's screen timeout ends a lesson: the browser stops the camera and the room drops. So the
 * screen stays on while the room is live, until the person leaves.
 */
export function useScreenAwake({ status, join, request }: ScreenAwakeInput): ScreenAwake {
  const [left, setLeft] = useState(false);
  const on = holds(status) && !left;
  const trace = useEffectEvent((event: RoomEventName) => reportRoomEvent(join, event));
  const ask = useEffectEvent(request);

  useEffect(() => {
    if (!on) return;
    return holdScreen({ request: () => ask(), trace: (event) => trace(event) });
  }, [on]);

  return { release: () => setLeft(true) };
}
