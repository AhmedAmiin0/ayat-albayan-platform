import type { BookingKind } from './contract';
import { days } from './draft.days';
import type { BookingDraft, StepKey } from './draft';
import { isNewStudent, newStudentReady } from '@/features/teaching/booking/steps/who/new-student';

// The package (and lesson length) comes before the slot: the repeat days depend on it. A trial
// has no invoice; a makeup picks the missed lesson instead of a package.
const FLOWS: Record<BookingKind, readonly StepKey[]> = {
  trial: ['students', 'teacher', 'package', 'slot', 'review'],
  package: ['students', 'teacher', 'package', 'slot', 'invoice', 'review'],
  makeup: ['students', 'missed', 'teacher', 'slot', 'invoice', 'review'],
};
/** The assistant's course of a subscription: the student, package and length fixed, no invoice. */
const COURSE_FLOW: readonly StepKey[] = ['teacher', 'slot', 'review'];
/**
 * A new trial date for an existing student: the student is fixed, the length is the last trial's
 * and may change (the package step shows only the length for a trial).
 */
const TRIAL_DATE_FLOW: readonly StepKey[] = ['teacher', 'package', 'slot', 'review'];

export const stepsFor = (kind: BookingKind): readonly StepKey[] => FLOWS[kind];

/** The steps of this draft: a reduced flow for a subscription's course or a new trial date. */
export function stepsOf(
  d: Pick<BookingDraft, 'kind' | 'course' | 'trialDate'>,
): readonly StepKey[] {
  if (d.course) return COURSE_FLOW;
  return d.trialDate ? TRIAL_DATE_FLOW : FLOWS[d.kind];
}

/** A course needs exactly its days a week; any other booking one picked slot at least. */
function slotReady(d: BookingDraft): boolean {
  if (d.startsAt === null) return false;
  return !d.course || days(d).length === d.course.perWeek;
}

/** A makeup is for one existing student; else the students picked or the new one typed in full. */
function studentsReady(d: BookingDraft): boolean {
  if (d.kind === 'makeup') return d.students.length === 1 && !d.leadId;
  return typesNewStudent(d) ? newStudentReady(d.newStudent) : d.students.length > 0;
}

const typesNewStudent = (d: BookingDraft): boolean => isNewStudent(d) && d.students.length === 0;

const READY: Record<StepKey, (d: BookingDraft) => boolean> = {
  students: studentsReady,
  missed: (d) => d.missed !== null,
  invoice: (d) => d.invoice !== null,
  teacher: (d) => d.teacher?.has_availability === true,
  slot: slotReady,
  package: () => true,
  review: () => true,
};

export const stepReady = (d: BookingDraft, step: StepKey): boolean => READY[step](d);
