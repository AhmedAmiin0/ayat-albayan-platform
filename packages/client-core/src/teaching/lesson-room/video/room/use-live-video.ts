import type { JoinRole } from '@ab/schedule';
import { useState } from 'react';
import { createVideoStore } from '../store/video-store';
import type { VideoStore } from '../store/video-store.types';
import { useVideoOpen } from '../store/use-video-open';
import { useVideoSync } from './use-video-sync';
import type { VideoRoomPort } from './video-room.port';

interface Held {
  identity: string | null;
  video: VideoStore;
}

interface LiveVideoInput {
  identity: string | null;
  role: JoinRole | null;
  /** In our classroom, connected and known in the room: the store rides the port. */
  live: boolean;
  /**
   * Still in the room, maybe reconnecting for a moment: the stage stays (the player keeps its
   * place) while the sync waits for `live`. Absent: the same as `live`.
   */
  present?: boolean;
  port: VideoRoomPort;
}

const hold = (identity: string | null, role: JoinRole | null): Held => ({
  identity,
  video: createVideoStore({ identity: identity ?? '', role }),
});

/**
 * One video store per LiveKit identity (a rejoin is a new identity, so a new store), on the room
 * while live. `open`: a video is on and this viewer is in the room.
 */
export function useLiveVideo(input: LiveVideoInput): { video: VideoStore; open: boolean } {
  const { identity, role, live, port, present = live } = input;
  const [held, setHeld] = useState<Held>(() => hold(identity, role));
  if (held.identity !== identity) setHeld(hold(identity, role));
  useVideoSync(held.video, live ? port : null);
  const shown = useVideoOpen(held.video);
  return { video: held.video, open: present && shown };
}
