import { joinNames, lessonWhenText } from '@ab/shared';
import { isOpenLesson } from '@ab/schedule';
import type { PushTarget } from '@/common/push/push.service';
import { familyTargets } from '@/common/push/family-readers';
import type { AttendLesson, AttendSlot, AttendTiming } from './lesson-attend.types';

// docs/76 §5, planned. Pure: LessonAttendRepo reads, this picks who is due for which notice,
// PushService writes one row per kind, subject and profile (its dedup key, rule 8).

const MIN_MS = 60_000;

/** Each notice's kind and subject suffix: the ask once, then ring 1 and ring 2 apart. */
const NOTICE: Readonly<Record<AttendSlot, { kind: PushTarget['kind']; suffix: string }>> = {
  ask: { kind: 'lesson_attend_ask', suffix: '' },
  ring1: { kind: 'lesson_attend_ring', suffix: ':1' },
  ring2: { kind: 'lesson_attend_ring', suffix: ':2' },
};

/**
 * The notice due now, from the latest window back: ring 2 within secondMin of the start, ring 1
 * within firstMin, the ask within askLeadMin. A lead at or under firstMin leaves the ask empty, so
 * ring 1 comes first. Nothing at or after the start.
 */
export function attendSlot(startsAt: string, t: AttendTiming): AttendSlot | null {
  const until = Date.parse(startsAt) - t.now.getTime();
  if (until <= 0) return null;
  const windows: readonly (readonly [AttendSlot, number])[] = [
    ['ring2', t.secondMin],
    ['ring1', t.firstMin],
    ['ask', t.askLeadMin],
  ];
  return windows.find(([, min]) => until <= min * MIN_MS)?.[0] ?? null;
}

const teacherAnswered = (l: AttendLesson): boolean =>
  l.teacher_confirmed_at !== null || l.teacher_entered;

/** Confirmed, or any request of theirs on the lesson: the family has answered (docs/76 §5). */
const familyAnswered = (l: AttendLesson): boolean => l.status === 'confirmed' || l.family_acted;

type Event = Omit<PushTarget, 'vars' | 'profileIds'>;

function teacherTargets(lesson: AttendLesson, event: Event): PushTarget[] {
  const login = lesson.teacher?.profile_id;
  if (!lesson.teacher || !login || teacherAnswered(lesson)) return [];
  const when = lessonWhenText(new Date(lesson.starts_at), lesson.teacher.tz);
  const student = joinNames(lesson.students.map((s) => s.name));
  return [{ ...event, vars: { student, when }, profileIds: [login] }];
}

/** Per student not yet in the room; a group lesson is the teacher's alone. */
function familySide(lesson: AttendLesson, event: Event): PushTarget[] {
  if (lesson.group || familyAnswered(lesson)) return [];
  const students = lesson.students.filter((s) => !s.entered);
  return familyTargets(event, { at: lesson.starts_at, students });
}

/** Every push due now for this lesson: each side that has not answered, apart. */
export function attendTargets(lesson: AttendLesson, t: AttendTiming): PushTarget[] {
  const slot = attendSlot(lesson.starts_at, t);
  if (!slot || !isOpenLesson(lesson.status)) return [];
  const { kind, suffix } = NOTICE[slot];
  // The time asked about: the attend button confirms only while the lesson still starts then.
  const data = { lessonId: lesson.id, startsAt: new Date(lesson.starts_at).toISOString() };
  const event = { kind, subject: `lesson:${lesson.id}${suffix}`, data };
  return [...teacherTargets(lesson, event), ...familySide(lesson, event)];
}
