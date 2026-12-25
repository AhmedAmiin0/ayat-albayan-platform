import type { RoomClient } from '@ab/web-kit/classroom/room/components/room-types';
import type { LoadRoomEngine } from './engine.types';
import { lazyRoom } from './lazy-room';

// The only import of the LiveKit room: a static one would put its SDK in every page that shows a
// join button (docs/51 §2).
const loadLivekit: LoadRoomEngine = async () => {
  const { createLivekitRoom } = await import('@ab/web-kit/classroom/room/livekit/livekit-room');
  return createLivekitRoom;
};

/** The room's client; its SDK starts loading here. */
export const openRoomEngine = (): RoomClient => lazyRoom(loadLivekit);

/** Fetches the SDK ahead of the join; a failure is left to the join itself to report. */
export const warmRoomEngine = (): void => void loadLivekit().catch(() => undefined);
