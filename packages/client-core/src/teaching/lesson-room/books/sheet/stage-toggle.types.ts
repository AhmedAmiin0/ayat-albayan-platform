import type { Call } from '../../../../core/http';
import type { MushafStore } from '../../mushaf';
import type { LastBook, OpenBook } from '../model';
import type { BookRoomAccess } from '../pages';
import type { BookStore } from '../store';

export interface StageToggleInput {
  books: BookStore;
  mushaf: MushafStore;
  access: BookRoomAccess & { call: Call };
  /** The mushaf's own switch is on for this leader. */
  quranOn: boolean;
  /** The book shown again was refused and is off the stage: the leader is told. */
  onRefused: () => void;
}

/** The same as each kit's room holds it. */
export interface StageToggleRoom {
  books: { store: BookStore; refused: { show: () => void } };
  mushaf: { mushaf: MushafStore; canShare: boolean };
  access: StageToggleInput['access'];
}

/** What one press does to the stage now. */
export interface StageOffer {
  does: 'hide' | 'show';
  what: 'book' | 'quran';
}

export interface StageToggle extends StageOffer {
  press: () => void;
}

export interface StageNow {
  book: OpenBook | null;
  quran: boolean;
  last: LastBook | null;
  /** This leader opens books here: not an admin visiting a lesson. */
  opensBooks: boolean;
  quranOn: boolean;
}
