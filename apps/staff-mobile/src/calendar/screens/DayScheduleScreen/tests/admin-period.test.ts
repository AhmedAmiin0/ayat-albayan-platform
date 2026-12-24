import { answeredOverview, OVERVIEW } from '@/calendar/overview/overview-fixtures';
import { ALL_TEACHERS } from '@/calendar/overview/schedule-filter';
import {
  compactDayOf,
  monthLessonsOf,
  monthTeacherName,
  paneOf,
  teacherOptions,
  weekLessonsOf,
  weekWindowsOf,
} from '@/calendar/screens/DayScheduleScreen/admin-period.helpers';

const overview = answeredOverview(OVERVIEW);

test('the pane: the detailed or compact day, the week or the month', () => {
  expect(paneOf('day', 'detailed')).toBe('detailed');
  expect(paneOf('day', 'compact')).toBe('compact');
  expect(paneOf('week', 'compact')).toBe('week');
  expect(paneOf('month', 'detailed')).toBe('month');
});

test('the week keeps the filtered teachers’ lessons, a moved-away one left out', () => {
  const all = weekLessonsOf(overview, ALL_TEACHERS);
  expect(all.length).toBeGreaterThan(0);
  expect(all.every((l) => l.status !== 'rescheduled')).toBe(true);
  const one = weekLessonsOf(overview, { ...ALL_TEACHERS, teacher: overview.teachers[1]?.id });
  expect(one.every((l) => l.teacher.id === overview.teachers[1]?.id)).toBe(true);
  expect(weekLessonsOf(undefined, ALL_TEACHERS)).toEqual([]);
});

test('the shown teachers’ working windows widen the week’s hours', () => {
  const [first, second] = overview.teachers;
  const all = overview.teachers.flatMap((tc) => tc.windows);
  expect(weekWindowsOf(overview, ALL_TEACHERS)).toEqual(all);
  expect(weekWindowsOf(overview, { ...ALL_TEACHERS, teacher: second?.id })).toEqual(
    second?.windows,
  );
  expect(first).toBeDefined();
});

test('the month keeps the filtered teachers’ lessons, by teacher id', () => {
  const month = {
    from: '',
    to: '',
    teachers: [
      {
        id: 'a',
        display_name_ar: 'Teacher A',
        display_name_en: null,
        gender: 'female' as const,
        programs: ['quran' as const],
      },
      {
        id: 'b',
        display_name_ar: 'Teacher B',
        display_name_en: null,
        gender: 'male' as const,
        programs: ['quran' as const],
      },
    ],
    lessons: [
      {
        id: 'l1',
        starts_at: '',
        ends_at: '',
        status: 'scheduled' as const,
        teacher_id: 'a',
        trial: false,
        makeup: false,
        students: [],
      },
      {
        id: 'l2',
        starts_at: '',
        ends_at: '',
        status: 'rescheduled' as const,
        teacher_id: 'b',
        trial: false,
        makeup: false,
        students: [],
      },
      {
        id: 'l3',
        starts_at: '',
        ends_at: '',
        status: 'confirmed' as const,
        teacher_id: 'b',
        trial: false,
        makeup: false,
        students: [],
      },
    ],
  };
  expect(monthLessonsOf(month, ALL_TEACHERS).map((l) => l.id)).toEqual(['l1', 'l3']);
  expect(monthLessonsOf(month, { ...ALL_TEACHERS, gender: 'male' }).map((l) => l.id)).toEqual([
    'l3',
  ]);
  expect(teacherOptions(month.teachers)).toEqual([
    { id: 'a', name: 'Teacher A' },
    { id: 'b', name: 'Teacher B' },
  ]);
  const nameOf = monthTeacherName(month.teachers);
  expect(nameOf({ teacher_id: 'b' })).toBe('Teacher B');
  expect(nameOf({ teacher_id: 'gone' })).toBe('');
});

test('the compact day: only the viewer’s day, unread until the week answers', () => {
  const thursday = compactDayOf(overview, {
    date: '2026-10-01',
    tz: 'Asia/Riyadh',
    filter: ALL_TEACHERS,
  });
  expect(thursday?.length).toBeGreaterThan(0);
  expect(thursday?.every((l) => l.starts_at.startsWith('2026-10-01'))).toBe(true);
  expect(compactDayOf(undefined, { date: '', tz: 'Asia/Riyadh', filter: ALL_TEACHERS })).toBe(
    undefined,
  );
});
