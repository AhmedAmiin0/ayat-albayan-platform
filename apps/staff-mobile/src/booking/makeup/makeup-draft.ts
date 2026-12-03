import { DURATIONS, type Duration } from '@ab/catalog';
import { teacherName, type LessonView } from '@ab/schedule';
import type { InvoiceDraft } from '@/booking/shared/contract';
import { DEFAULT_MINUTES } from '@/booking/trial/lib/package-choice';
import { locale } from '@ab/mobile-kit';
import { z } from 'zod';

/** The missed lesson a makeup is for, as the schedule row hands it over (route params). */
export interface MakeupSource {
  lessonId: string;
  studentId: string;
  studentName: string;
  /** The student's zone: the slot's small clock, and the rule's. */
  tz: string;
  /** When the missed lesson was (UTC instant). */
  missedAt: string;
  /** The original's length, which the makeup keeps. */
  durationMin: Duration;
  teacherId: string;
  teacherName: string;
}

export interface MakeupDraft {
  source: MakeupSource;
  /** Preselected as the original's teacher; the admin may pick another. */
  teacher: { id: string; name: string };
  startsAt: string | null;
  invoice: InvoiceDraft | null;
}

export function makeupDraft(source: MakeupSource): MakeupDraft {
  return {
    source,
    teacher: { id: source.teacherId, name: source.teacherName },
    startsAt: null,
    invoice: null,
  };
}

/** The row's lesson and student as route params (a route carries strings only). */
export function makeupParams(
  lesson: LessonView,
  student: LessonView['students'][number],
): Record<keyof MakeupSource, string> {
  return {
    lessonId: lesson.id,
    studentId: student.id,
    studentName: student.name,
    tz: student.tz,
    missedAt: lesson.starts_at,
    durationMin: String(lengthOf(lesson)),
    teacherId: lesson.teacher.id,
    teacherName: teacherName(lesson.teacher, locale),
  };
}

type Params = Partial<Record<keyof MakeupSource, string | string[]>>;

const param = z.string().min(1);
const sourceParams = z.object({
  lessonId: param,
  studentId: param,
  studentName: param,
  tz: param,
  missedAt: param,
  durationMin: param.transform(Number).pipe(z.literal(DURATIONS)),
  teacherId: param,
  teacherName: param,
});

/** null when a param is missing, so a bad link shows not-found. */
export const sourceFromParams = (p: Params): MakeupSource | null =>
  sourceParams.safeParse(p).data ?? null;

/** The original's length when it is one the slots API offers (30/45/60/90); else the form's 45. */
export function lengthOf(lesson: LessonView): Duration {
  const min = Math.round((Date.parse(lesson.ends_at) - Date.parse(lesson.starts_at)) / 60_000);
  return DURATIONS.find((d) => d === min) ?? DEFAULT_MINUTES;
}
