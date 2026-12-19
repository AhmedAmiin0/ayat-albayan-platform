import type { StageKind, StageShown } from './RoomStage.types';

const STAGES = [
  { kind: 'board', shows: ({ board }: StageShown) => board.shown },
  { kind: 'book', shows: ({ books }: StageShown) => books.open && books.access !== null },
  { kind: 'mushaf', shows: ({ mushaf }: StageShown) => mushaf.open },
] as const;

/**
 * One thing on the stage: the board the staff just opened, else a shared book, else the shared
 * mushaf page, else the videos.
 */
const stageOf = (shown: StageShown): StageKind =>
  STAGES.find((s) => s.shows(shown))?.kind ?? 'grid';

/** Which stage shows, one flag each. */
export const stageFlags = (shown: StageShown): Record<StageKind, boolean> => {
  const kind = stageOf(shown);
  return {
    board: kind === 'board',
    book: kind === 'book',
    mushaf: kind === 'mushaf',
    grid: kind === 'grid',
  };
};

/** The board on the stage hides the page and book share buttons; a book leader gets the books. */
export const shareButtons = (shown: Pick<StageShown, 'board'> & { canShareBooks: boolean }) => ({
  books: !shown.board.shown && shown.canShareBooks,
  mushaf: !shown.board.shown && !shown.canShareBooks,
});
