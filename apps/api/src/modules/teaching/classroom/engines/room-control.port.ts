import type { JoinRole, MuteSource } from '@ab/schedule';

/** One person in one room, by the identity their join minted. */
export interface RoomPerson {
  room: string;
  identity: string;
}

/** Everything one person ever joined a room as, while a token of it may still be good. */
export interface PersonInRoom {
  room: string;
  /** Not seen leaving; the one staff chose comes first. */
  inside: readonly string[];
  left: readonly string[];
}

export interface MutePerson extends RoomPerson {
  source: MuteSource;
}

export interface ShareRight extends RoomPerson {
  /** Their role in the room. */
  role: JoinRole;
  allow: boolean;
}

/** A room that is open now. createdAt null: its server did not say since when. */
export interface LiveRoom {
  name: string;
  createdAt: Date | null;
}

/**
 * What staff and the jobs do to a room on the server it is on (docs/82 §3). An act on one person
 * throws our own HTTP errors: 404 participant_not_found, 502 livekit_error when the provider
 * refuses. `close` and `list` pass the provider's error on: their callers only log or count it.
 */
export interface RoomControl {
  /** Its keys are set. */
  readonly configured: boolean;
  /** Put out now; already gone counts as done. */
  remove(person: RoomPerson): Promise<void>;
  /** Put out wherever they are inside, and what they hold lets them back into nothing. */
  revokeAndRemove(person: PersonInRoom): Promise<void>;
  /** They may turn it back on themselves. */
  mute(person: MutePerson): Promise<void>;
  setScreenShare(person: ShareRight): Promise<void>;
  /** Everyone out; false: it was already gone. */
  close(room: string, now: Date): Promise<boolean>;
  list(): Promise<LiveRoom[]>;
}
