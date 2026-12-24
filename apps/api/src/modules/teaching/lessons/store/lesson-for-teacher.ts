import type { LessonStatus } from '@ab/catalog';
import type { LessonView } from '@ab/schedule';
import { COURSE_PAUSE_REASON } from '@ab/shared';
import { maskPhones } from '@/common/rules/phone-mask';

type Reading = (text: string) => string | null;

const pauseOnly: Reading = (text) => (text === COURSE_PAUSE_REASON ? text : null);
const hidden: Reading = () => null;

/**
 * Whose cancel text she reads, as her apps show it (client-core lesson-changes.ts): an admin's own
 * words can carry money, so of those only the pause of a course.
 */
const CANCEL_REASON: Partial<Record<LessonStatus, Reading>> = {
  cancelled_by_teacher: maskPhones,
  cancelled_by_admin: pauseOnly,
  rescheduled: maskPhones,
  excused: maskPhones,
};

const readAs = (read: Reading, text: string | null): string | null =>
  text === null ? null : read(text);

const requestWithoutPhone = (
  asked: LessonView['pending_proposal'],
): LessonView['pending_proposal'] => asked && { ...asked, note: readAs(maskPhones, asked.note) };

/**
 * A lesson as its teacher may read it: same keys, without the admin's notes (why a clash was
 * overridden, which clashes) and without a family's phone typed into a text.
 */
export const lessonForTeacher = (view: LessonView): LessonView => ({
  ...view,
  cancel_reason: readAs(CANCEL_REASON[view.status] ?? hidden, view.cancel_reason),
  override_reason: null,
  conflicts: [],
  pending_proposal: requestWithoutPhone(view.pending_proposal),
});
