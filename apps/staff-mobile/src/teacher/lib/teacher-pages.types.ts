import type { TeacherGate } from '@ab/settings';

/** A guarded teacher route: a page switch, or the meetings (the meetings.* permission keys). */
export type TeacherRouteGate = TeacherGate | 'meetings';
