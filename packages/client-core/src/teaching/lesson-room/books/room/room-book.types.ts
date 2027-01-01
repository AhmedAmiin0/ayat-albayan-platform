import type { JoinRole } from '@ab/schedule';
import type { BookMessage } from '@ab/shared';
import type { ChannelPort, MushafSaved } from '../../mushaf';
import type { BookStore } from '../store';

export interface RoomBookInput {
  /** This viewer's LiveKit identity once known in the room. */
  identity: string | null;
  role: JoinRole | null;
  port: ChannelPort<BookMessage>;
  connected: boolean;
  /**
   * Still in the room, maybe reconnecting for a moment: the book stays on its stage while the
   * sync waits for `connected`. Absent: the same as `connected`.
   */
  present?: boolean;
  /** Where a leader's book is kept across a reload (one key per room); absent: not kept. */
  saved?: MushafSaved | undefined;
}

/** settings.classroom_books_enabled as the room knows it. */
export interface BooksSwitch {
  enabled: boolean;
  /**
   * `enabled` is the server's value, not the default while the settings load (or an old saved
   * one), so a restored book is never closed on it. Absent: known.
   */
  known?: boolean | undefined;
}

/** Something the leader sees until it is hidden. */
export interface Shown {
  shown: boolean;
  show: () => void;
  hide: () => void;
}

export interface RoomBook {
  store: BookStore;
  /** Known in the room under an identity and connected. */
  live: boolean;
  /** Live with a book on the stage. */
  open: boolean;
  sheet: Shown;
  /** The line that a book shown again was refused. */
  refused: Shown;
}
