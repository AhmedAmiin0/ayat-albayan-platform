import type { Attendance, LessonStatus } from '@ab/catalog';
import type { TrialLesson } from './trial-state.types';

const BASE: TrialLesson = {
  status: 'scheduled',
  attendance: null,
  starts_at: '2026-12-31T10:00:00.000Z',
  ends_at: '2026-12-31T10:45:00.000Z',
};

const MINUTES_45 = 45 * 60_000;

interface TrialLessonBuilder {
  startingAt: (at: string) => TrialLessonBuilder;
  withStatus: (status: LessonStatus) => TrialLessonBuilder;
  held: () => TrialLessonBuilder;
  absent: () => TrialLessonBuilder;
  attended: (attendance: Attendance) => TrialLessonBuilder;
  build: () => TrialLesson;
}

/** A trial lesson of 45 minutes: `aTrialLesson().startingAt(at).held().build()`. */
export function aTrialLesson(row: TrialLesson = BASE): TrialLessonBuilder {
  const next = (patch: Partial<TrialLesson>) => aTrialLesson({ ...row, ...patch });
  return {
    startingAt: (at) =>
      next({ starts_at: at, ends_at: new Date(Date.parse(at) + MINUTES_45).toISOString() }),
    withStatus: (status) => next({ status }),
    held: () => next({ status: 'completed', attendance: 'on_time' }),
    absent: () => next({ attendance: 'absent' }),
    attended: (attendance) => next({ attendance }),
    build: () => row,
  };
}
