import { useEffect, useEffectEvent } from 'react';
import type { EngineJoin } from './engine.types';
import { warmRoomEngine } from './room-engine';

/** For a screen that comes before a room: the call's SDK loads while it shows. */
export function useWarmRoomEngine(join?: EngineJoin): void {
  const warm = useEffectEvent(() => warmRoomEngine(join));
  useEffect(() => warm(), []);
}
