import type { ReopenLesson } from '../room-end.types';

const BASE: ReopenLesson = { ends_at: '2026-10-05T16:45:00.000Z', held: true };

interface Builder {
  cancelled: () => Builder;
  moved: () => Builder;
  build: () => ReopenLesson;
}

const from = (row: ReopenLesson): Builder => ({
  cancelled: () => from({ ...row, held: false }),
  moved: () => from({ ...row, held: false }),
  build: () => row,
});

/** A held lesson ending at 16:45 UTC: `aRoomLesson().cancelled().build()`. */
export const aRoomLesson = (): Builder => from(BASE);
