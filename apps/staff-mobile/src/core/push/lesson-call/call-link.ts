import type { CallLink } from '@ab/mobile-kit';
import { roomRoute } from '@/classroom';

/** app/room/[kind]/[id] in this app's scheme, with the student whose chat the room shows. */
export const staffCallLink: CallLink = (ring) =>
  `ayatalbayan:/${roomRoute({ kind: 'lesson', id: ring.lessonId }, { studentId: ring.studentId })}`;
