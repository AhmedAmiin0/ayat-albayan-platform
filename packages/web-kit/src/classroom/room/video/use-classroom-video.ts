import { useLiveVideo } from '@ab/client-core/video';
import { useState } from 'react';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';
import { livekitVideoPort } from './livekit-video.adapter';
import type { RoomVideo, RoomVideoInput } from './room-video.types';

const identityIn = (room: RoomController): string | null =>
  room.snap.tiles.find((tile) => tile.isLocal)?.identity ?? null;

/** In our classroom (not a Meet lesson), connected, and known in the room by identity. */
const isLive = ({ room, join }: RoomVideoInput, identity: string | null): boolean =>
  join.meet !== true && identity !== null && room.snap.status === 'connected';

/**
 * The room's video on the LiveKit data channel. Everyone in our classroom follows a video; the
 * switch only hides the entry to start one. The port listens from the first render.
 */
export function useClassroomVideo(input: RoomVideoInput): RoomVideo {
  const identity = identityIn(input.room);
  const [port] = useState(() => livekitVideoPort(input.room));
  const live = isLive(input, identity);
  const held = useLiveVideo({ identity, role: input.join.role, live, port });
  return { ...held, enabled: live && input.options.enabled };
}
