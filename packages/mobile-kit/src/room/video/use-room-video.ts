import { useLiveVideo } from '@ab/client-core/video';
import { useState } from 'react';
import { inRoom } from '../model/room-presence';
import { nativeVideoPort } from './native-video.adapter';
import type { RoomVideo, RoomVideoInput } from './video.types';

const identityIn = ({ snap }: RoomVideoInput): string | null =>
  snap.tiles.find((tile) => tile.local)?.identity ?? null;

/** In our classroom (not a Meet lesson), connected, and known in the room by identity. */
const isLive = (input: RoomVideoInput, identity: string | null): boolean =>
  !input.join.meet && identity !== null && input.snap.status === 'connected';

/**
 * The room's video on the phone room's data channel (the web's use-classroom-video). Everyone
 * follows a video; the switch only hides the entry to start one.
 */
export function usePhoneRoomVideo(input: RoomVideoInput): RoomVideo {
  const identity = identityIn(input);
  const [port] = useState(() => nativeVideoPort(input.room));
  const live = isLive(input, identity);
  const present = !input.join.meet && identity !== null && inRoom(input.snap.status);
  const held = useLiveVideo({ identity, role: input.join.role, live, present, port });
  return { ...held, enabled: live && input.options.enabled };
}
