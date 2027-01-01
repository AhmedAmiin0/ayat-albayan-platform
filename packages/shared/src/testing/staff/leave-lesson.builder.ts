import type { LessonStudentView, LessonView } from '@ab/schedule';
import type { CourseHour, CoverRow, CoverStudent, CoverTeacher } from '../../schedule/stand-in';

const HUDA: CoverTeacher = {
  id: 'f5000000-0000-4000-8000-000000000001',
  name: 'هدى سمير',
  avatar_url: null,
  gender: 'female',
  is_regular: false,
  taught_before: false,
  has_login: true,
};
type NewStudent = Omit<CoverStudent, 'guardian_id'> & Partial<CoverStudent>;

const ofFamily = (student: NewStudent): CoverStudent => ({ guardian_id: student.id, ...student });
const student = (n: number): CoverStudent => ({
  id: `f6000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  name: `طالبة ${n}`,
  gender: 'female',
  guardian_id: `f6000000-0000-4000-8001-${String(n).padStart(12, '0')}`,
});
const COURSE: readonly CourseHour[] = [
  { weekday: 1, start_time: '17:00', tz: 'Asia/Riyadh' },
  { weekday: 3, start_time: '17:00', tz: 'Asia/Riyadh' },
];

const inLesson = ({ id, name }: CoverStudent): LessonStudentView => ({
  id,
  name,
  code: 'AB-1001',
  tz: 'Asia/Riyadh',
  attendance: null,
  chargeable: true,
  seq: null,
});

/** Monday 18 January 2027, 17:00 to 18:00 in Riyadh. */
const VIEW: LessonView = {
  id: 'f7000000-0000-4000-8000-000000000001',
  rule_id: null,
  teacher: {
    id: 'f5000000-0000-4000-8000-000000000009',
    display_name_ar: 'محمود علي',
    tz: 'Africa/Cairo',
  },
  starts_at: '2027-01-18T14:00:00.000Z',
  ends_at: '2027-01-18T15:00:00.000Z',
  status: 'scheduled',
  meeting_link: null,
  cancel_reason: null,
  override_reason: null,
  confirmed_at: null,
  rescheduled_from_id: null,
  students: [],
  allowed_events: ['cancel_by_teacher', 'cancel_by_admin', 'reschedule'],
  conflicts: [],
  pending_proposal: null,
};
const LESSON: CoverRow = {
  students: [student(1)],
  group: null,
  programs: ['quran'],
  lesson: VIEW,
  teacher_has_login: true,
  asked_time: null,
  started: false,
  days: null,
  way: 'lesson',
  proposed: HUDA,
};

interface LeaveLessonBuilder {
  lesson: (id: string, startsAt: string, endsAt: string) => LeaveLessonBuilder;
  /** Each a child of a family of their own unless `guardian_id` says otherwise. */
  of: (...students: NewStudent[]) => LeaveLessonBuilder;
  group: (size: number) => LeaveLessonBuilder;
  course: (...days: CourseHour[]) => LeaveLessonBuilder;
  /** The family asked for this start and has no answer yet. */
  asked: (time: string) => LeaveLessonBuilder;
  /** Its hour has come and nobody answered. */
  started: () => LeaveLessonBuilder;
  propose: (teacher: Partial<CoverTeacher>) => LeaveLessonBuilder;
  /** The teacher on leave has no account. */
  withoutLogin: () => LeaveLessonBuilder;
  nobodyFits: () => LeaveLessonBuilder;
  build: () => CoverRow;
}

/** A girl's lesson inside a leave, with a proposal: `aLeaveLesson().nobodyFits().build()`. */
export function aLeaveLesson(row: CoverRow = LESSON): LeaveLessonBuilder {
  const step = (patch: Partial<CoverRow>) => aLeaveLesson({ ...row, ...patch });
  return {
    lesson: (id, starts_at, ends_at) => step({ lesson: { ...row.lesson, id, starts_at, ends_at } }),
    of: (...students) => step({ students: students.map(ofFamily) }),
    group: (size) => step({ students: Array.from({ length: size }, (_, i) => student(i + 1)) }),
    course: (...days) => step({ way: 'course', days: days.length > 0 ? days : [...COURSE] }),
    asked: (asked_time) => step({ asked_time }),
    started: () => step({ started: true, proposed: null }),
    propose: (teacher) => step({ proposed: { ...HUDA, ...teacher } }),
    withoutLogin: () => step({ teacher_has_login: false }),
    nobodyFits: () => step({ proposed: null }),
    build: () => ({
      ...row,
      lesson: { ...row.lesson, students: row.students.map(inLesson) },
    }),
  };
}
