import { LivePresence } from '@ab/web-kit/portal/lessons/room/LivePresence';
import type { Props } from './RoomPresence.types';
import { useRoomPresence } from './use-room-presence';

/** Who is inside, from the lesson's `room` (the list reloads every 30 s), while it is live. */
export function RoomPresence(props: Props) {
  const { live } = useRoomPresence(props);
  if (!live) return null;
  return <LivePresence live={live} />;
}
