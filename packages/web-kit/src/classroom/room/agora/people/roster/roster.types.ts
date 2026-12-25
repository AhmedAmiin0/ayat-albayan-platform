import type { AgoraPerson } from '@ab/schedule';
import type { RoomPresence, RoomSender } from '@ab/web-kit/classroom/room/components/room-types';
import type { Directory } from '@ab/web-kit/classroom/room/agora/people';

export interface RosterOptions {
  directory: Directory;
  /** This page's own second client, which its room sees as one more person. */
  isMine: (uid: number) => boolean;
  presence: (event: RoomPresence) => void;
  changed: () => void;
}

/** Someone the room shows. */
export interface Present {
  uid: number;
  /** Null when the api has not named them in time. */
  person: AgoraPerson | null;
  identity: string;
}

/** Who is in the channel, by the names of the directory. */
export interface Roster {
  came: (uid: number) => void;
  left: (uid: number) => void;
  /** A uid shows video: a second client's kind (screen or board) is asked for again. */
  showed: (uid: number) => void;
  /** The directory has a new list. */
  named: () => void;
  others: () => Present[];
  /** Whether a second client's kind is known by now. */
  isSettled: (screenUid: number) => boolean;
  /** Everyone the api named, as presence reports them. */
  senders: () => RoomSender[];
  stop: () => void;
}
