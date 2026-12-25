import type { RoomEngine } from './engine.types';
import { roomEngine } from './engine.schemas';

const LAST_ENGINE_KEY = 'ab.classroom.engine';

/** The engine of this browser's last room; LiveKit's when there was none, or storage is blocked. */
export function lastEngine(): RoomEngine {
  try {
    return roomEngine.parse(localStorage.getItem(LAST_ENGINE_KEY));
  } catch {
    return 'livekit';
  }
}

export function keepEngine(engine: RoomEngine): void {
  try {
    localStorage.setItem(LAST_ENGINE_KEY, engine);
  } catch {
    // Storage blocked: the next page warms LiveKit's SDK, and the join fetches the right one.
  }
}
