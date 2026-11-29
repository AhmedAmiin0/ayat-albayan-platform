import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { answered, lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { t } from '@ab/web-kit';
import { MyWeek } from '@/features/teaching/teacher/lessons/MyWeek/MyWeek';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const SUNDAY = answered(lesson({ id: 'a', starts_at: '2026-10-04T14:00:00.000Z' }));
const failLessons = (path: string) =>
  path.startsWith('/teachers/me/lessons') ? Promise.reject(new Error('down')) : Promise.resolve([]);
const lessonCalls = () =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .filter(([p]) => String(p).startsWith('/teachers/me/lessons')).length;

// docs/48: the schedule re-reads her lessons every 30 s, and a failed poll never blanks the grid.
describe('«جدولي» poll', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it('polls every 30 s and keeps the grid when a poll fails', async () => {
    mockApi.onRead(({ path }) =>
      Promise.resolve(path.startsWith('/teachers/me/lessons') ? [SUNDAY] : []),
    );
    renderWithClient(<MyWeek />);
    await screen.findByRole('table', { name: t.schedule.grid });
    expect(lessonCalls()).toBe(1);
    mockApi.onRead(byPath(failLessons));
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    await waitFor(() => expect(lessonCalls()).toBe(2));
    expect(screen.getByRole('table', { name: t.schedule.grid })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('an error with nothing cached offers a retry', async () => {
    mockApi.onRead(byPath(failLessons));
    renderWithClient(<MyWeek />);
    expect(await screen.findByRole('button', { name: t.teacherStudents.retry })).toBeTruthy();
  });
});
