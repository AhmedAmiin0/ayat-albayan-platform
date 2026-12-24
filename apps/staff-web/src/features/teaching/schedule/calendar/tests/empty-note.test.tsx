import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { configWrapper } from '@ab/web-kit/testing';
import { LessonMonth, LessonWeek } from '@/features/teaching/schedule/calendar';

const LESSON = {
  id: 'l1',
  starts_at: '2026-10-04T14:00:00.000Z',
  ends_at: '2026-10-04T15:00:00.000Z',
  status: 'scheduled' as const,
  students: [{ name: 'Student A' }],
  teacher: { display_name_ar: 'Teacher B' },
};
const NOW = new Date('2026-10-04T09:00:00.000Z');

const wrapper = configWrapper(false);
const week = (lessons: (typeof LESSON)[]) =>
  render(
    <LessonWeek lessons={lessons} date="2026-10-04" now={NOW} onOpen={vi.fn()} onDay={vi.fn()} />,
    { wrapper },
  );
const month = (lessons: (typeof LESSON)[]) =>
  render(
    <LessonMonth
      lessons={lessons}
      date="2026-10-04"
      today="2026-10-04"
      onOpen={vi.fn()}
      onDay={vi.fn()}
    />,
    { wrapper },
  );

describe('the empty note above the calendars', () => {
  it('says an empty week has no lessons and still draws the week', () => {
    week([]);
    expect(screen.getByText(t.schedule.empty)).toBeTruthy();
    expect(screen.getByTestId('calendar-week')).toBeTruthy();
  });

  it('says an empty month has no lessons and still draws the month', () => {
    month([]);
    expect(screen.getByText(t.teacherSchedule.noLessonsMonth)).toBeTruthy();
    expect(screen.getByTestId('calendar-month')).toBeTruthy();
  });

  it('says nothing above a week or month with lessons', () => {
    week([LESSON]);
    month([LESSON]);
    expect(screen.queryByText(t.schedule.empty)).toBeNull();
    expect(screen.queryByText(t.teacherSchedule.noLessonsMonth)).toBeNull();
  });
});
