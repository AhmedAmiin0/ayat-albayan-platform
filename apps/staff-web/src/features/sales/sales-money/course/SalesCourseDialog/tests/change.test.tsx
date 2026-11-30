import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SLOT } from '@/features/teaching/booking/wizard-fixture';
import { t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import {
  COURSE_STUDENT_ID,
  COURSE_VIEW,
  NEXT_SUN,
  NEXT_SUN_LATER,
  NEXT_WED,
  PREVIOUS,
  routeRenewal,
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

// The course to change, booked ahead from Sunday 11 October (its own first week, after today).
const CURRENT = {
  ...PREVIOUS,
  startsOn: '2026-10-11',
  opensOn: '2026-10-11',
  endsOn: '2026-11-07',
  running: false,
};
const RUNNING = { ...COURSE_VIEW, blocked: 'course_exists' as const, current: CURRENT };
const openDialog = () =>
  renderWithClient(<SalesCourseDialog studentId={COURSE_STUDENT_ID} onClose={vi.fn()} />);
const changeButton = () => screen.findByRole('button', { name: t.booking.courseChange.changeDays });
const weekdayDay = (weekday: 0 | 3, date: number) =>
  new RegExp(`^${t.enums.weekday[weekday]} ${date} `);
const day = (weekday: 0 | 3, date: number) =>
  screen.findByRole('region', { name: weekdayDay(weekday, date) });

/** routeRenewal plus this week's Sunday 4 October 17:00 among the free slots. */
function routeWithToday(view: typeof RUNNING): void {
  routeRenewal(apiFetch, view);
  const base = apiFetch.getMockImplementation();
  const slots = [SLOT, NEXT_SUN, NEXT_SUN_LATER, NEXT_WED].map((at) => ({
    starts_at: at,
    ends_at: at,
    conflicts: [],
  }));
  apiFetch.mockImplementation((path: string) =>
    path.startsWith('/sales/booking/slots')
      ? Promise.resolve({ teacher_tz: 'Africa/Cairo', step_min: 45, slots })
      : base?.(path),
  );
}

describe('«تغيير أيام الحلقات» from the sales chat (owner 2026-10-18)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('a course running today is called running', async () => {
    routeRenewal(apiFetch, {
      ...RUNNING,
      current: { ...CURRENT, startsOn: '2026-09-13', running: true },
    });
    openDialog();
    expect(await screen.findByText(t.booking.courseChange.running)).toBeTruthy();
    expect(screen.queryByText(t.booking.courseChange.upcoming)).toBeNull();
  });

  it("a pending change (its new days start later, the old ones still run): running, the grid opens on the prefilled picks' week", async () => {
    routeWithToday({ ...RUNNING, current: { ...CURRENT, running: true } });
    openDialog();
    expect(await screen.findByText(t.booking.courseChange.running)).toBeTruthy();
    fireEvent.click(await changeButton());
    // The picks start on the new set's Sunday 11 October: its week opens, with them pressed.
    const sun11 = await day(0, 11);
    expect(
      within(sun11)
        .getByRole('button', { name: /5:00 م/ })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      within(await day(3, 14))
        .getByRole('button', { name: /7:30 م/ })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(screen.queryByRole('region', { name: weekdayDay(0, 4) })).toBeNull();
    // Previous week reaches this week: the old Sunday 4 October slot is there, not pressed.
    fireEvent.click(screen.getByRole('button', { name: t.schedule.prevWeek }));
    const sun4 = await day(0, 4);
    expect(
      within(sun4)
        .getByRole('button', { name: /5:00 م/ })
        .getAttribute('aria-pressed'),
    ).toBe('false');
  });

  it("a running course late in the Riyadh week (Friday 9 October) opens on its picks' week, picks pressed", async () => {
    vi.setSystemTime(new Date('2026-10-09T09:00:00.000Z'));
    routeRenewal(apiFetch, {
      ...RUNNING,
      current: { ...CURRENT, startsOn: '2026-09-13', opensOn: '2026-10-09', running: true },
    });
    openDialog();
    fireEvent.click(await changeButton());
    expect(
      within(await day(0, 11))
        .getByRole('button', { name: /5:00 م/ })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      within(await day(3, 14))
        .getByRole('button', { name: /7:30 م/ })
        .getAttribute('aria-pressed'),
    ).toBe('true');
  });
});
