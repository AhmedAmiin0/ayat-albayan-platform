import type { RoomJoinResult } from '@ab/schedule';
import type { RoomClient } from '@ab/web-kit/classroom/room/components/room-types';

/** Fetches an engine's SDK and resolves to its client factory. */
export type LoadRoomEngine = () => Promise<() => RoomClient>;

/** What says which engine a room is on, and what its client needs before it connects. */
export type EngineJoin = Pick<RoomJoinResult, 'room' | 'role' | 'agora'>;

export type RoomEngine = 'livekit' | 'agora';

/** An engine's own import(): its SDK reaches only the pages whose room is on it. */
export type EngineLoaders = Readonly<
  Record<RoomEngine, () => Promise<(join: EngineJoin) => RoomClient>>
>;
