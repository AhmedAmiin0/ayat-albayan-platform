import { clockOfHhmm } from '@ab/time';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ABRAR, next, pickDay } from '@/features/teaching/booking/wizard-fixture';
import { t, locale } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { continueText } from '@/features/sales/sales-money/course/course-continue';
import {
  COURSE_STUDENT_ID,
  NEXT_SUN,
  RENEWAL_VIEW,
  routeCourseSend,
  routeRenewal,
} from '@/features/sales/sales-money/course/course-fixture';
import { SalesCourseDialog } from '@/features/sales/sales-money/course/SalesCourseDialog/SalesCourseDialog';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

/** The cycle the suite reads times in (test-setup saves 24 h). */
const C12 = { cycle: '12', locale, tz: 'Asia/Riyadh' } as const;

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
const startDate = () => screen.getByLabelText(t.courseDays.startDate);
const taken = (n: 0 | 3) =>
  t.booking.courseChange.continueTaken.replace('{day}', t.enums.weekday[n]);

async function continueToSlots(): Promise<void> {
  renderWithClient(<SalesCourseDialog studentId={COURSE_STUDENT_ID} onClose={vi.fn()} />);
  expect(await screen.findByText(continueText(RENEWAL_VIEW, C12))).toBeTruthy();
  const same = screen.getByRole('button', { name: t.booking.courseChange.continueSameDays });
  // Enabled once the previous teacher is found among the teachers she can book.
  await waitFor(() => expect(same.hasAttribute('disabled')).toBe(false));
  fireEvent.click(same);
  const abrar = await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) });
  await waitFor(() => expect(abrar).toHaveProperty('checked', true));
  next();
}

describe('«تابِع بنفس الأيام» in «أيام الحلقات» (owner 2026-10-18)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
    routeRenewal(apiFetch);
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('prefills the previous teacher and days, on the week the new course opens, and checks them', async () => {
    routeCourseSend(apiSend);
    await continueToSlots();
    await dayHolds(0, '17:00');
    await dayHolds(3, '19:30');
    // A renewal starts the day after the previous course: never earlier (courseOpensOn).
    expect(startDate()).toHaveProperty('value', '2026-10-11');
    expect(startDate().getAttribute('min')).toBe('2026-10-11');
    expect(await screen.findByText(t.booking.seriesFree)).toBeTruthy();
    const check = apiSend.mock.calls.find(([, path]) => path === '/sales/booking/check');
    expect(check?.[2]).toMatchObject({
      teacherId: ABRAR.id,
      byday: [0, 3],
      startsOn: '2026-10-11',
      startsAt: NEXT_SUN,
    });
    expect(screen.getByRole('button', { name: t.booking.next }).hasAttribute('disabled')).toBe(
      false,
    );
  });

  it('a prefilled day no longer free is named; another time that day replaces it', async () => {
    routeCourseSend(apiSend, {
      conflicts: [{ kind: 'teacher_busy', startsAt: NEXT_SUN, endsAt: NEXT_SUN }],
    });
    await continueToSlots();
    expect(await screen.findByText(taken(0))).toBeTruthy();
    expect(screen.queryByText(taken(3))).toBeNull();
    await pickDay(0, '18:00');
    await dayHolds(0, '18:00');
    await waitFor(() => expect(screen.queryByText(taken(0))).toBeNull());
    const bodies = apiSend.mock.calls
      .filter(([, path]) => path === '/sales/booking/check')
      .map(([, , b]) => b as { startsAt: string });
    expect(bodies.at(-1)?.startsAt).toBe('2026-10-11T15:00:00.000Z');
  });
});
