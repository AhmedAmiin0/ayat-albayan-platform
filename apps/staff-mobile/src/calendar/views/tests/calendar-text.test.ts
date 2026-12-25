import { t } from '@ab/mobile-kit';
import { lessonStatusText } from '@/core/ui/feedback/lesson-status';
import {
  calendarText,
  dayHead,
  firstName,
  groupSpoken,
  hourLabel,
} from '@/calendar/views/calendar-text';

const lessonA = {
  id: 'a',
  starts_at: '2026-10-01T13:00:00.000Z',
  ends_at: '2026-10-01T13:30:00.000Z',
  status: 'cancelled_by_admin' as const,
  students: [{ name: 'Student A One' }, { name: 'Student B' }],
};
const words = {
  tz: 'Asia/Riyadh',
  cycle: '24' as const,
  status: lessonStatusText(true),
  teacher: () => 'Teacher B',
};

test('a block shows the clock and the first student’s first name', () => {
  const text = calendarText(words);
  expect(text.time(lessonA)).toBe('16:00');
  expect(text.title(lessonA)).toBe('Student');
  expect(firstName({ students: [] })).toBe('');
});

test('a block is spoken with students, teacher, day, time and the status word', () => {
  expect(calendarText(words).spoken(lessonA)).toBe(
    t.scheduleViews.blockLabel
      .replace('{students}', `Student A One${t.common.listSeparator}Student B`)
      .replace('{teacher}', 'Teacher B')
      .replace('{day}', 'الخميس 1 أكتوبر')
      .replace('{time}', '16:00')
      .replace('{status}', t.enums.lessonStatus.cancelled_by_admin),
  );
});

test('a lesson given to somebody else at its hour is spoken as that', () => {
  const given = { ...lessonA, status: 'rescheduled' as const, given_to_stand_in: true };
  expect(calendarText(words).spoken(given)).toContain(t.lessons.givenAway.full);
});

test('the look is the lesson status look: a cancelled one is struck', () => {
  expect(calendarText(words).look(lessonA)).toEqual({ tone: 'neutral', glyph: 'struck' });
});

test('the 12 hour axis drops the minutes; the 24 hour one keeps them', () => {
  expect(hourLabel(16, '12')).toBe('4 م');
  expect(hourLabel(9, '24')).toBe('09:00');
});

test('a day head: the short weekday, the day of the month, the spoken day and today', () => {
  expect(dayHead('2026-10-01', '2026-10-01')).toEqual({
    weekday: 'خ',
    number: '1',
    spoken: `الخميس 1 أكتوبر${t.common.listSeparator}${t.schedule.today}`,
    today: true,
  });
  expect(dayHead('2026-10-02', '2026-10-01').today).toBe(false);
});

test('a group is spoken with its count, day and hours', () => {
  const group = { items: [lessonA, lessonA], date: '2026-10-01', start: 960, end: 1005 };
  expect(groupSpoken(group, '24')).toBe(
    t.scheduleViews.groupListLabel
      .replace('{lessons}', 'حلقتان')
      .replace('{day}', 'الخميس 1 أكتوبر')
      .replace('{from}', '16:00')
      .replace('{to}', '16:45'),
  );
});
