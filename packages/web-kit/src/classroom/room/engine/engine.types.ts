import type { RoomClient } from '@ab/web-kit/classroom/room/components/room-types';

/** Fetches an engine's SDK and resolves to its client factory. */
export type LoadRoomEngine = () => Promise<() => RoomClient>;
