import type { AgoraPerson, JoinRole, MuteSource, RoomControl } from '@ab/schedule';
import type { Directory } from '@ab/web-kit/classroom/room/agora/people';
import type { Wire } from '@ab/web-kit/classroom/room/agora/wire';

export interface ControlOptions {
  me: { identity: string; role: JoinRole };
  directory: Directory;
  send: Wire['send'];
  /** Turns my own device off, and says that staff did it. */
  mute: (source: MuteSource) => Promise<void>;
}

/** The engine's own messages: what LiveKit's server tells the people itself (docs/82 §4). */
export interface Control {
  /** After the api accepted a mute or a share grant. */
  send: (message: RoomControl) => Promise<void>;
  /** `from` is the person Agora's uid stands for, never a name in the message. */
  hear: (payload: Uint8Array, from: AgoraPerson) => Promise<void>;
}
