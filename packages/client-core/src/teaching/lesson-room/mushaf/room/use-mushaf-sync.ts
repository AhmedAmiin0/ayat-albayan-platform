import { useEffect } from 'react';
import type { MushafStore } from '../store';
import { connectMushaf } from './connect-mushaf';
import type { MushafRoomPort } from './mushaf-room.port';

/** Keeps the store on the room while both exist; `null` while the room is not connected. */
export function useMushafSync(mushaf: MushafStore, port: MushafRoomPort | null): void {
  useEffect(() => (port ? connectMushaf(mushaf, port) : undefined), [mushaf, port]);
}
