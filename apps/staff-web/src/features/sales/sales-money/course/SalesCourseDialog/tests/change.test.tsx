import { clockOfHhmm } from '@ab/time';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t, locale } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import {
  COURSE_STUDENT_ID,
  COURSE_VIEW,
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
const WEEKDAY: Record<string, string> = t.enums.weekday;
/** The day is ticked and its row reads this time (the family's wall clock). */
async function dayHolds(weekday: number, time: string): Promise<void> {
  const day = WEEKDAY[String(weekday)] ?? '';
  expect(await screen.findByRole('checkbox', { name: day, checked: true })).toBeTruthy();
  const row = screen.getByRole('region', { name: t.courseDays.timeFor.replace('{day}', day) });
  const at = t.booking.dayAt.replace('{day}', day).replace('{time}', clockOfHhmm(time, '12', locale));
  // Signed out here, the viewer reads the device zone: the title may add the course city.
  expect(within(row).getByText(at, { exact: false })).toBeTruthy();
}
/** The start date input holds `value` and goes back no earlier than `min`. */
function startHolds(value: string, min: string): void {
  const start = screen.getByLabelText(t.courseDays.startDate);
  expect(start).toHaveProperty('value', value);
  expect(start.getAttribute('min')).toBe(min);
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

  it("a pending change (its new days start later, the old ones still run): running, the picker opens on the prefilled picks' first date", async () => {
    routeRenewal(apiFetch, { ...RUNNING, current: { ...CURRENT, running: true } });
    openDialog();
    expect(await screen.findByText(t.booking.courseChange.running)).toBeTruthy();
    fireEvent.click(await changeButton());
    // The picks start on the new set's Sunday 11 October, its days ticked at their times.
    await dayHolds(0, '17:00');
    await dayHolds(3, '19:30');
    // It can still start this week: the date goes back to today, Saturday 3 October.
    startHolds('2026-10-11', '2026-10-03');
  });

  it("a running course late in the Riyadh week (Friday 9 October) opens on its picks' first date, days ticked", async () => {
    vi.setSystemTime(new Date('2026-10-09T09:00:00.000Z'));
    routeRenewal(apiFetch, {
      ...RUNNING,
      current: { ...CURRENT, startsOn: '2026-09-13', opensOn: '2026-10-09', running: true },
    });
    openDialog();
    fireEvent.click(await changeButton());
    await dayHolds(0, '17:00');
    await dayHolds(3, '19:30');
    startHolds('2026-10-11', '2026-10-09');
  });
});
