import type { PresenceEvent } from './room-presence.repo';

/** What another module does when someone comes into or leaves a lesson room. */
export interface RoomHook {
  joined(e: PresenceEvent): Promise<void>;
  left(e: PresenceEvent): Promise<void>;
}
