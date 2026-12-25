import { leaveLessonMutations } from '@ab/client-core';
import { call } from '@ab/mobile-kit';

/** One write a choice, 404 while the part is off. */
export const leaveWrites = leaveLessonMutations(call);

/** The decisions of one leave: its page is not left while one is on its way. */
export const decidingKey = (timeOffId: string) => ['lessons', 'in-leave', timeOffId, 'decide'];
