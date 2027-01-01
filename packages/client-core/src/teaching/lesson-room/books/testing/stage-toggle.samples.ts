import { createMushafStore, type MushafStore } from '../../mushaf';
import type { StageToggleInput } from '../sheet/stage-toggle.types';
import { createBookStore, type BookStore } from '../store';
import { BOOK_ID, TEACHER, VERSION } from './book-state.builder';
import { MEETING_ROOM } from './lesson-book.builder';

const BOOK = { id: BOOK_ID, version: VERSION };
const noop = () => undefined;
const access: StageToggleInput['access'] = {
  call: () => Promise.reject(new Error('sample')),
  target: MEETING_ROOM,
  token: 'sample',
};

/** What the one button reads, after `did` this to a leader's stage. */
function roomAfter(did: (books: BookStore, mushaf: MushafStore) => void) {
  const [store, mushaf] = [createBookStore(TEACHER), createMushafStore(TEACHER)];
  did(store, mushaf);
  const refused = { shown: false, show: noop, hide: noop };
  return { books: { store, refused }, access, mushaf: { mushaf, canShare: true } };
}

/** The button's four states, for the kits' showcases, by what a press does in each. */
export const stageToggleSamples = () => ({
  hideBook: roomAfter((books) => books.open(BOOK)),
  showBook: roomAfter((books) => {
    books.open(BOOK);
    books.close();
  }),
  hideQuran: roomAfter((_, mushaf) => mushaf.open()),
  showQuran: roomAfter(noop),
});
