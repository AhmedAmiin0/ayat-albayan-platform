import type { RoomClient } from '@ab/web-kit/classroom/room/components/room-types';
import type { EngineJoin, EngineLoaders, RoomEngine } from './engine.types';
import { keepEngine, lastEngine } from './last-engine';
import { ENGINE_LOAD_MS, lazyRoom } from './lazy-room';

// The only imports of the rooms: a static one would put its SDK in every page that shows a join
// button (docs/51 §2), and in the pages whose room is on the other engine.
const LOADERS: EngineLoaders = {
  livekit: async () =>
    (await import('@ab/web-kit/classroom/room/livekit/livekit-room')).createLivekitRoom,
  agora: async () => (await import('@ab/web-kit/classroom/room/agora')).openAgoraRoom,
};

/**
 * Agora's SDK is 346 KB against LiveKit's 135: it gets as much longer to arrive, or a slow line
 * that carries a lesson on LiveKit would never open one on Agora.
 */
const LOAD_LIMIT_MS: Readonly<Record<RoomEngine, number>> = {
  livekit: ENGINE_LOAD_MS,
  agora: 36_000,
};

const engineOf = (join: EngineJoin): RoomEngine => (join.agora ? 'agora' : 'livekit');

/** The room's client; the SDK of its engine starts loading here. */
export function openRoomEngine(join: EngineJoin): RoomClient {
  const engine = engineOf(join);
  keepEngine(engine);
  const load = async () => {
    const make = await LOADERS[engine]();
    return () => make(join);
  };
  return lazyRoom(load, LOAD_LIMIT_MS[engine]);
}

/**
 * Fetches the SDK ahead of the join: of the room's engine once that is known, before it that of
 * this browser's last room. A failure is left to the join itself to report.
 */
export const warmRoomEngine = (join?: EngineJoin): void =>
  void LOADERS[join ? engineOf(join) : lastEngine()]().catch(() => undefined);
