import { leaveLessonMutations } from '@ab/client-core';
import { call } from '@ab/mobile-kit';

/** One write a choice, 404 while the part is off. */
export const leaveWrites = leaveLessonMutations(call);
