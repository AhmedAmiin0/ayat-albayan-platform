import type { CourseHour, CoverRow, CoverStudent, CoverTeacher } from '../../schedule/stand-in';

const HUDA: CoverTeacher = {
  id: 'f5000000-0000-4000-8000-000000000001',
  name: 'هدى سمير',
  avatar_url: null,
  gender: 'female',
  taught_before: false,
};
const student = (n: number): CoverStudent => ({
  id: `f6000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  name: `طالبة ${n}`,
  gender: 'female',
});
const COURSE: readonly CourseHour[] = [
  { weekday: 1, start_time: '17:00', tz: 'Asia/Riyadh' },
  { weekday: 3, start_time: '17:00', tz: 'Asia/Riyadh' },
];

/** Monday 18 January 2027, 17:00 to 18:00 in Riyadh. */
const LESSON: CoverRow = {
  students: [student(1)],
  group: null,
  programs: ['quran'],
  lesson: {
    id: 'f7000000-0000-4000-8000-000000000001',
    starts_at: '2027-01-18T14:00:00.000Z',
    ends_at: '2027-01-18T15:00:00.000Z',
  },
  days: null,
  way: 'lesson',
  proposed: HUDA,
};

interface LeaveLessonBuilder {
  lesson: (id: string, startsAt: string, endsAt: string) => LeaveLessonBuilder;
  of: (...students: CoverStudent[]) => LeaveLessonBuilder;
  group: (size: number) => LeaveLessonBuilder;
  course: (...days: CourseHour[]) => LeaveLessonBuilder;
  propose: (teacher: Partial<CoverTeacher>) => LeaveLessonBuilder;
  nobodyFits: () => LeaveLessonBuilder;
  build: () => CoverRow;
}

/** A girl's lesson inside a leave, with a proposal: `aLeaveLesson().nobodyFits().build()`. */
export function aLeaveLesson(row: CoverRow = LESSON): LeaveLessonBuilder {
  const step = (patch: Partial<CoverRow>) => aLeaveLesson({ ...row, ...patch });
  return {
    lesson: (id, starts_at, ends_at) => step({ lesson: { id, starts_at, ends_at } }),
    of: (...students) => step({ students }),
    group: (size) => step({ students: Array.from({ length: size }, (_, i) => student(i + 1)) }),
    course: (...days) => step({ way: 'course', days: days.length > 0 ? days : [...COURSE] }),
    propose: (teacher) => step({ proposed: { ...HUDA, ...teacher } }),
    nobodyFits: () => step({ proposed: null }),
    build: () => row,
  };
}
