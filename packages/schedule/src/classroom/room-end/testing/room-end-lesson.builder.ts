import type { ReopenLesson } from '../room-end.types';

const BASE: ReopenLesson = {
  status: 'scheduled',
  starts_at: '2026-10-05T16:00:00.000Z',
  ends_at: '2026-10-05T16:45:00.000Z',
};

interface Builder {
  cancelled: () => Builder;
  moved: () => Builder;
  build: () => ReopenLesson;
}

const from = (row: ReopenLesson): Builder => ({
  cancelled: () => from({ ...row, status: 'cancelled_by_admin' }),
  moved: () => from({ ...row, status: 'rescheduled' }),
  build: () => row,
});

/** A held 45-minute lesson, 16:00 to 16:45 UTC: `aRoomLesson().cancelled().build()`. */
export const aRoomLesson = (): Builder => from(BASE);
