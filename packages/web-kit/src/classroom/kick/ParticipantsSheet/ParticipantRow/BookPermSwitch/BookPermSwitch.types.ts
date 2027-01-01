import type { BookStore } from '@ab/client-core/books';

/** The shared book's one student permission, the same on every family row. */
export interface BookPermRow {
  store: BookStore;
  /** More than one family seat: the hint says the switch is for every student. */
  group: boolean;
  /** A meeting: the hint says «guests». */
  meeting: boolean;
}

export interface BookPermSwitchProps {
  perm: BookPermRow;
  /** The person on the row, so each row's switch has its own accessible name. */
  name: string;
}
