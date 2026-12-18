import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { WEEKLY_SEEDS, weeklyRead } from '@ab/web-kit/testing';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { CHANGE_VIEW, COURSE, NOW } from '@/features/teaching/booking/course-change/change-fixture';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { RescheduleForm } from '@/features/teaching/schedule/reschedule/RescheduleForm';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const READS: [string, unknown][] = [
  ['/booking/course/change', CHANGE_VIEW],
  ['/booking/weekly-slots', weeklyRead(WEEKLY_SEEDS)],
  ['/booking/slots', { teacher_tz: 'Africa/Cairo', step_min: 45, slots: [] }],
  ['/invoices', []],
];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(NOW));
  mockApi.onRead(byPath((path: string) => READS.find(([p]) => path.startsWith(p))?.[1]));
});
afterEach(() => {
  vi.useRealTimers();
  mockApi.reset();
});

function renderMove(courseId: string | null) {
  const moved = lesson({ id: 'l-1', starts_at: '2026-10-04T14:00:00.000Z' });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RescheduleForm
        lesson={{ ...moved, course_subscription_id: courseId }}
        onBack={vi.fn()}
        onDone={vi.fn()}
      />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('radio', { name: t.lessons.scope.rule }));
}

const changeDays = () => screen.queryByRole('region', { name: t.booking.courseChange.changeDays });

it('a course lesson’s «this and later» opens its change days on the course’s own days', async () => {
  renderMove(COURSE.subscriptionId);
  expect(changeDays()).toBeTruthy();
  const sunday = await screen.findByRole('checkbox', { name: t.enums.weekday[0] });
  expect(sunday).toHaveProperty('checked', true);
  expect(screen.queryByRole('button', { name: t.lessons.rescheduleSubmit })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: t.booking.back }));
  expect(changeDays()).toBeNull();
  expect(screen.getByRole('radio', { name: t.lessons.scope.one })).toHaveProperty('checked', true);
});

it('a lesson of no course keeps the rule move with its repeat days', () => {
  renderMove(null);
  expect(changeDays()).toBeNull();
  expect(screen.getByRole('button', { name: t.lessons.rescheduleSubmit })).toBeTruthy();
});
