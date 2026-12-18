import type { StageKind, StageShown } from './RoomStage.types';

const STAGES = [
  { kind: 'book', shows: ({ books }: StageShown) => books.open && books.access !== null },
  { kind: 'mushaf', shows: ({ mushaf }: StageShown) => mushaf.open },
] as const;

/** One thing on the stage: a shared book, else the shared mushaf page, else the videos. */
const stageOf = (shown: StageShown): StageKind =>
  STAGES.find((s) => s.shows(shown))?.kind ?? 'grid';

/** Which stage shows, one flag each. */
export const stageFlags = (shown: StageShown): Record<StageKind, boolean> => {
  const kind = stageOf(shown);
  return { book: kind === 'book', mushaf: kind === 'mushaf', grid: kind === 'grid' };
};
