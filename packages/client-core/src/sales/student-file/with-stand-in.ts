import type { AttendanceAsked } from '@ab/shared';

/** This client reads who stood in, so it asks for it (docs/83 §5.7). */
export const WITH_STAND_IN = { with: 'given_to_stand_in' } as const satisfies AttendanceAsked;
