import { useEffect } from 'react';
import { warmRoomEngine } from './room-engine';

/** For a screen that comes before a room: the call's SDK loads while it shows. */
export function useWarmRoomEngine(): void {
  useEffect(warmRoomEngine, []);
}
