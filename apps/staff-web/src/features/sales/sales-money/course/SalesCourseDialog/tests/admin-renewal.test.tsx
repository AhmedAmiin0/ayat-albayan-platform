import type { BookedCourse, SalesCourseView } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ABRAR, next, pickDay } from '@/features/teaching/booking/wizard-fixture';
import { t } from '@ab/web-kit';
import { weeklyRead } from '@ab/web-kit/testing';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import {
  BOOKED,
  COURSE_STUDENT_ID,
  COURSE_VIEW,
} from '@/features/sales/sales-money/course/course-fixture';
import { SalesCourseDialog } from '@/features/sales/sales-money/course/SalesCourseDialog/SalesCourseDialog';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

// Friday + Saturday 09:00 Riyadh, ended last week; the teacher now works 10:00–22:00 Cairo.
const PREVIOUS: BookedCourse = {
  subscriptionId: 'e0000000-0000-4000-8000-0000000000b0',
  teacherId: ABRAR.id,
  teacherTz: 'Africa/Cairo',
  durationMin: 45,
  tz: 'Asia/Riyadh',
  startsOn: '2026-08-28',
  endsOn: '2026-09-26',
  running: false,
  opensOn: '2026-10-03',
  days: [
    { weekday: 5, startTimeLocal: '09:00' },
    { weekday: 6, startTimeLocal: '09:00' },
  ],
  lessonsTotal: 8,
  perWeek: 2,
};
const VIEW: SalesCourseView = { ...COURSE_VIEW, previous: PREVIOUS };
const OUTSIDE = ['2026-10-09T06:00:00.000Z', '2026-10-10T06:00:00.000Z'].map((at) => ({
  kind: 'outside_availability',
  startsAt: at,
  endsAt: at,
}));
const SEEDS = [5, 6].map((weekday) => ({ weekday, time: '18:00' }));

function route(): void {
  const reads: [string, unknown][] = [
    ['/booking/course', VIEW],
    ['/booking/teachers', [ABRAR]],
    ['/booking/weekly-slots', weeklyRead(SEEDS, 'Africa/Cairo')],
  ];
  apiFetch.mockImplementation((path: string) => {
    const hit = reads.find(([prefix]) => path.startsWith(prefix));
    return hit ? Promise.resolve(hit[1]) : Promise.reject(new Error(`unmocked ${path}`));
  });
  apiSend.mockImplementation((_m: string, path: string, body: unknown) => {
    const outside = JSON.stringify(body).includes('"09:00"');
    const check = { conflicts: outside ? OUTSIDE : [] };
    return Promise.resolve(path === '/booking/check' ? check : BOOKED);
  });
}

const taken = (n: 5 | 6) =>
  t.booking.courseChange.continueTaken.replace('{day}', t.enums.weekday[n]);
const nextButton = () => screen.getByRole('button', { name: t.booking.next });

describe('«same days as before» when those hours are now outside the teacher’s hours', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
    route();
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('names both days on the days step, says why, and another time books', async () => {
    renderWithClient(
      <SalesCourseDialog studentId={COURSE_STUDENT_ID} onClose={vi.fn()} mode="admin" />,
    );
    const same = await screen.findByRole('button', {
      name: t.booking.courseChange.continueSameDays,
    });
    await waitFor(() => expect(same.hasAttribute('disabled')).toBe(false));
    fireEvent.click(same);
    const abrar = await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) });
    await waitFor(() => expect(abrar).toHaveProperty('checked', true));
    next();
    expect(await screen.findByText(taken(5))).toBeTruthy();
    expect(screen.getByText(taken(6))).toBeTruthy();
    const why = t.booking.conflict.outside_availability.split(' (')[0] ?? '';
    expect(screen.getAllByText(new RegExp(why)).length).toBeGreaterThan(0);
    expect(nextButton().hasAttribute('disabled')).toBe(true);
    await pickDay(5, '18:00');
    await pickDay(6, '18:00');
    expect(await screen.findByText(t.booking.seriesFree)).toBeTruthy();
    expect(screen.queryByText(taken(5))).toBeNull();
    expect(nextButton().hasAttribute('disabled')).toBe(false);
  });
});
