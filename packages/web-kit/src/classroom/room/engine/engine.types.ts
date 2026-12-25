import type { RoomJoinResult } from '@ab/schedule';
import type { z } from 'zod';
import type { MediaChoice, RoomClient } from '@ab/web-kit/classroom/room/components/room-types';
import type { roomEngine } from './engine.schemas';

/** Fetches an engine's SDK and resolves to its client factory. */
export type LoadRoomEngine = () => Promise<() => RoomClient>;

/** What says which engine a room is on, and what its client needs before it connects. */
export type EngineJoin = Pick<RoomJoinResult, 'room' | 'role' | 'agora'>;

export type RoomEngine = z.infer<typeof roomEngine>;

/** An engine's own import(): its SDK reaches only the pages whose room is on it. */
export type EngineLoaders = Readonly<
  Record<RoomEngine, () => Promise<(join: EngineJoin) => RoomClient>>
>;

type BeforeOpen = 'snapshot' | 'setMic' | 'setCamera' | 'disconnect';

/** What a room answers by itself until its engine is open. */
export interface HeldCall extends Pick<RoomClient, BeforeOpen> {
  /** The devices to join with: the device check's choice, the taps made since over it. */
  media: (chosen?: MediaChoice) => MediaChoice;
}
