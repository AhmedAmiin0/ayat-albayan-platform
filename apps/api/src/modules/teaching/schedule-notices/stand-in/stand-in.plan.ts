import { joinNames } from '@ab/shared';
import { clockOf, weekdayDayMonth } from '@ab/time';
import type { PushTarget } from '@/common/push/push.service';
import { studentsOf } from '@/modules/teaching/schedule-notices/notice.build';
import { families, readersOf } from '@/modules/teaching/schedule-notices/notice.families';
import { isUpcoming } from '@/modules/teaching/schedule-notices/notice.plan';
import type { DecidedLesson, FirstTeacher, Hearer, Reader } from './stand-in.types';
import { wordsOf } from './stand-in.words';

// Who hears what became of a lesson of a leave, by today's two kinds with words of their own
// (docs/83 §5.7). No WhatsApp here: the family's booking confirmation went with the change.

const KINDS = {
  family: 'lesson_rescheduled',
  holder: 'lesson_rescheduled',
  first: 'lesson_cancelled',
} as const satisfies Record<Hearer, PushTarget['kind']>;
const HEARERS = ['family', 'holder', 'first'] as const;

function readers({ lesson, first }: DecidedLesson): Record<Hearer, Reader[]> {
  const students = studentsOf(lesson);
  const teacher = (one: FirstTeacher | null): Reader[] =>
    one ? [{ profileId: one.profile_id, tz: one.tz, students }] : [];
  const family = families(students).flatMap((home) =>
    readersOf(home).map(({ profile_id: profileId, tz }) => ({
      ...{ profileId, tz },
      students: home.students,
    })),
  );
  return { family, holder: teacher(lesson.teacher), first: teacher(first) };
}

const subjectOf = ({ change, lesson }: DecidedLesson): string =>
  change.kind === 'lesson_kept'
    ? `${lesson.id}:kept:${change.timeOffId}:${change.answeredAt}`
    : `${lesson.id}@${Date.parse(lesson.starts_at)}`;

function event(decided: DecidedLesson, { tz, students }: Reader) {
  const { lesson } = decided;
  const at = new Date(lesson.starts_at);
  const [student] = students;
  return {
    subject: subjectOf(decided),
    vars: {
      student: joinNames(students.map(({ name }) => name)),
      teacher: lesson.teacher?.display_name_ar ?? '',
      day: weekdayDayMonth(at, { tz, locale: 'ar' }),
      time: clockOf(at, { tz, locale: 'ar', cycle: '12' }),
    },
    data: { lessonId: lesson.id, ...(student ? { studentId: student.id } : {}) },
  };
}

/** One bell and push per person with a login; none to whoever decided, nor once it started. */
export function planDecided(decided: DecidedLesson, now: Date): PushTarget[] {
  if (!isUpcoming({ at: new Date(decided.lesson.starts_at) }, now)) return [];
  const words = wordsOf(decided);
  const people = readers(decided);
  return HEARERS.flatMap((hearer) => {
    const wording = words[hearer];
    if (!wording) return [];
    return people[hearer].flatMap((reader) => {
      const { profileId } = reader;
      if (!profileId || profileId === decided.change.actorId) return [];
      return [{ ...event(decided, reader), kind: KINDS[hearer], wording, profileIds: [profileId] }];
    });
  });
}
