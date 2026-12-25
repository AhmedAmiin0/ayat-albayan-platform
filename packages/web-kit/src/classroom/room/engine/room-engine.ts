import type { RoomClient } from '@ab/web-kit/classroom/room/components/room-types';
import type { EngineJoin, EngineLoaders, RoomEngine } from './engine.types';
import { lazyRoom } from './lazy-room';

// The only imports of the rooms: a static one would put its SDK in every page that shows a join
// button (docs/35), and in the pages whose room is on the other engine.
const LOADERS: EngineLoaders = {
  livekit: async () =>
    (await import('@ab/web-kit/classroom/room/livekit/livekit-room')).createLivekitRoom,
  agora: async () => (await import('@ab/web-kit/classroom/room/agora')).openAgoraRoom,
};

const engineOf = (join: EngineJoin | undefined): RoomEngine => (join?.agora ? 'agora' : 'livekit');

/** The room's client; the SDK of its engine starts loading here. */
export const openRoomEngine = (join: EngineJoin): RoomClient =>
  lazyRoom(async () => {
    const make = await LOADERS[engineOf(join)]();
    return () => make(join);
  });

/**
 * Fetches the SDK ahead of the join, LiveKit's until a join names Agora; a failure is left to the
 * join itself to report.
 */
export const warmRoomEngine = (join?: EngineJoin): void =>
  void LOADERS[engineOf(join)]().catch(() => undefined);
