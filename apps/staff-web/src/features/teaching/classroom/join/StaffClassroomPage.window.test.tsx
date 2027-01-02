import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, opensAtText, t } from '@ab/web-kit';
import { StaffClassroomPage } from './StaffClassroomPage';

const OPENS = '2026-10-03T15:45:00.000Z';
const EDGES = { opens_at: OPENS, closes_at: '2026-10-03T17:00:00.000Z' };
const error = new ApiError(403, { code: 'outside_lesson_window', ...EDGES });

async function alertAt(now: string) {
  vi.setSystemTime(new Date(now));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StaffClassroomPage lessonId="l-9" join={() => Promise.reject(error)} />
    </QueryClientProvider>,
  );
  return (await screen.findByRole('alert')).textContent;
}

beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

describe('StaffClassroomPage: a join refused outside the lesson’s window', () => {
  it('after the end: the lesson is over, never an opening time of the past', async () => {
    expect(await alertAt('2026-10-03T17:00:01.000Z')).toBe(t.classroom.closedHint);
  });

  it('the day before: the opening time with its day', async () => {
    const now = '2026-10-02T12:00:00.000Z';
    expect(await alertAt(now)).toBe(opensAtText(OPENS, '12', new Date(now)));
  });

  it('refused although it is open by this clock: the server’s opening time', async () => {
    const now = '2026-10-03T15:45:00.000Z';
    expect(await alertAt(now)).toBe(opensAtText(OPENS, '12', new Date(now)));
  });
});
