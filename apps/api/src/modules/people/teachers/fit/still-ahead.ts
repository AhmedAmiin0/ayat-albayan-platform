import { OCCUPYING_LESSON_STATUSES } from '@ab/schedule';

/** The statuses of a lesson that is still to be held. */
export const AHEAD = [...OCCUPYING_LESSON_STATUSES];

/** A pause moves the last day on when it ends, so a paused rule runs whatever its last day says. */
export const stillRuns = (now: Date): string =>
  `status.eq.paused,ends_on.is.null,ends_on.gte.${now.toISOString().slice(0, 10)}`;
