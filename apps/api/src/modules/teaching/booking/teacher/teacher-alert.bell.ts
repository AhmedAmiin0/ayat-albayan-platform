import { joinNames, lessonWhenText } from '@ab/shared';
import type { PlaceAction } from '@ab/schedule';
import { ar } from '@/common/infra/i18n/server-text';
import type { PushTarget } from '@/common/push/push.service';
import type { AlertLesson, AlertTeacher } from './teacher-alert.plan';
import type { PlaceChanged } from './teacher-alert.types';

interface Bell {
  teacher: AlertTeacher;
  lesson: AlertLesson;
  names: readonly string[];
  studentId: string | undefined;
  change: PlaceChanged | undefined;
}

/** Two students added to one lesson are two alerts; a booking has one key per lesson. */
export const changeSuffix = (change: PlaceChanged | undefined): string =>
  change ? `:${change.id}` : '';

type Words = Partial<Pick<PushTarget, 'title' | 'body'>>;

/** An added student is a new student, as after a booking; one who left needs words of their own. */
const WORDS: Record<PlaceAction, (change: PlaceChanged) => Words> = {
  add: () => ({}),
  remove: ({ scope }) => ({ ...ar.lessons.place.teacher[scope] }),
};

/** A stand-in has this one lesson of the series, whatever the change covers. */
const scopeFor = (lesson: AlertLesson, { scope }: PlaceChanged) =>
  lesson.stand_in_for ? 'one' : scope;

/** The teacher's bell row and push; null without a login to show it to. */
export function alertBell({ teacher, lesson, names, studentId, change }: Bell): PushTarget | null {
  if (!teacher.profile_id) return null;
  const when = lessonWhenText(new Date(lesson.starts_at), teacher.tz);
  return {
    kind: 'new_student',
    subject: `${lesson.id}${changeSuffix(change)}`,
    vars: { student: joinNames(names), when },
    ...(change && WORDS[change.action]({ ...change, scope: scopeFor(lesson, change) })),
    data: { lessonId: lesson.id, ...(studentId ? { studentId } : {}) },
    profileIds: [teacher.profile_id],
  };
}
