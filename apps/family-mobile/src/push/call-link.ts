import type { CallLink } from '@ab/mobile-kit';
import { roomHref } from '@/room';

/** app/room/[id] in this app's scheme: the call's answer opens the student's lesson room. */
export const familyCallLink: CallLink = (ring) =>
  `ayatalbayanfamily:/${roomHref({ lessonId: ring.lessonId, studentId: ring.studentId })}`;
