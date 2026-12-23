import type { RoomStatus } from './room-types';

const IN_ROOM: ReadonlySet<RoomStatus> = new Set<RoomStatus>(['connected', 'reconnecting']);

/**
 * Still in the room: connected, or reconnecting for a moment on a network handover. The shared
 * page, book and video stay on their stages through it; only their sync waits for `connected`.
 */
export const inRoom = (status: RoomStatus): boolean => IN_ROOM.has(status);
