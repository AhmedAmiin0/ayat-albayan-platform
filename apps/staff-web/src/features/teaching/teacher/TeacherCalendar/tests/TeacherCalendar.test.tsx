import type { TeacherMe } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import type { SchedulePeriod } from '@ab/schedule';
import { TeacherCalendar } from '@/features/teaching/teacher/TeacherCalendar';
import { teacherScheduleView } from '@/features/teaching/teacher/schedule/teacher-schedule-view';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const ME: TeacherMe = {
  id: 't-1',
  display_name_ar: 'معلمة',
  gender: 'female',
  programs: ['quran'],
  tz: 'Africa/Cairo',
  meeting_link: null,
  meeting_mode: null,
  platform_classroom: false,
  students: [],
};

function renderCalendar(period: SchedulePeriod | undefined) {
  mockApi.onRead(({ path }) => Promise.resolve(path === '/teachers/me' ? ME : []));
  const onPeriod = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <TeacherCalendar period={period} onPeriod={onPeriod} />
    </QueryClientProvider>,
  );
  return onPeriod;
}

const seg = (name: string) => screen.getByRole('button', { name });

describe('TeacherCalendar «يوم | أسبوع | شهر»', () => {
  it('week: the week grid; the toggle asks for the month', async () => {
    const onPeriod = renderCalendar('week');
    expect(await screen.findByText(t.teacherDash.noLessonsWeek)).toBeTruthy();
    expect(seg(t.schedule.viewWeek).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(seg(t.schedule.viewMonth));
    expect(onPeriod).toHaveBeenCalledWith('month');
    expect(teacherScheduleView.getState().period).toBe('month');
  });

  it('month: the month grid with its own arrows, and no availability toggle', async () => {
    renderCalendar('month');
    expect(await screen.findByRole('group', { name: t.teacherSchedule.monthGrid })).toBeTruthy();
    expect(seg(t.schedule.viewMonth).getAttribute('aria-pressed')).toBe('true');
    expect(seg(t.teacherSchedule.nextMonth)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.availability.title })).toBeNull();
  });

  it('day: her day with its steps; a plain visit opens the period this browser last showed', async () => {
    renderCalendar('day');
    expect(await screen.findByText(t.teacherSchedule.noLessonsDay)).toBeTruthy();
    expect(seg(t.schedule.nextDay)).toBeTruthy();
    teacherScheduleView.setState({ period: 'month' });
    renderCalendar(undefined);
    expect(await screen.findByRole('group', { name: t.teacherSchedule.monthGrid })).toBeTruthy();
  });
});
