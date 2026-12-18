import { packagePerWeek } from '@ab/money';
import { draftPicks, withPicks, type BookingDraft } from '@/features/teaching/booking/draft/draft';
import type {
  CourseDaysFrame,
  CoursePlan,
  WeeklyAsk,
} from '@/features/teaching/booking/steps/slots/CourseDaysPicker';

// A package's slot step on the course days picker (docs/75): the assistant's course from its
// subscription, the admin's package from its size (call 2: it ends on its N-th lesson too).

type PlanDraft = Pick<BookingDraft, 'startsAt' | 'extra' | 'kind' | 'course'>;

/** The package's lessons ('8' → 8); none for a size that names no count. */
const sizeLessons = (pkg: BookingDraft['pkg']): number => Number(pkg) || 0;

export function frameOf(d: Pick<BookingDraft, 'tz' | 'pkg' | 'course'>): CourseDaysFrame {
  const usual = d.course?.prefilled?.[0]?.startTimeLocal ?? null;
  if (!d.course) {
    return { tz: d.tz, lessonsTotal: sizeLessons(d.pkg), perWeek: packagePerWeek(d.pkg), usual };
  }
  const { lessonsTotal, perWeek, startsOn, earliest } = d.course;
  return { tz: d.tz, lessonsTotal, perWeek, earliest, opensOn: startsOn, usual };
}

type AskDraft = Pick<BookingDraft, 'teacher' | 'durationMin' | 'students'>;

export const askOf = (d: AskDraft): WeeklyAsk => ({
  teacherId: d.teacher?.id ?? '',
  durationMin: d.durationMin,
  studentIds: d.students.map((s) => s.id),
});

export const planOfDraft = (d: PlanDraft): CoursePlan => ({
  picks: draftPicks(d),
  prefilled: [...(d.course?.prefilled ?? [])],
});

/** The draft fields of a plan: its picks, and for a course the days' own times. */
export function planPatch(d: PlanDraft, plan: CoursePlan): Partial<BookingDraft> {
  const picks = withPicks(plan.picks);
  return d.course ? { ...picks, course: { ...d.course, prefilled: plan.prefilled } } : picks;
}
