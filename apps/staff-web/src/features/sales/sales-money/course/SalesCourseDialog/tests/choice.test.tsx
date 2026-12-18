import { pickUpToProgress } from '@ab/schedule';
import { clockOfHhmm } from '@ab/time';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ABRAR, next } from '@/features/teaching/booking/wizard-fixture';
import { t, locale } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { adjustText, continueText } from '@/features/sales/sales-money/course/course-continue';
import {
  COURSE_STUDENT_ID,
  RENEWAL_VIEW,
  routeCourseSend,
  routeRenewal,
} from '@/features/sales/sales-money/course/course-fixture';
import { SalesCourseDialog } from '@/features/sales/sales-money/course/SalesCourseDialog/SalesCourseDialog';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

/** The web reads every time in 12 h. */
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

const openDialog = () =>
  renderWithClient(<SalesCourseDialog studentId={COURSE_STUDENT_ID} onClose={vi.fn()} />);
const sameButton = () =>
  screen.findByRole('button', { name: t.booking.courseChange.continueSameDays });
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
const ticked = () =>
  within(screen.getByRole('group', { name: new RegExp(`^${t.booking.pickDays}`) }))
    .queryAllByRole('checkbox', { checked: true });

describe('the renewal’s choice in «أيام الحلقات» (owner 2026-10-18)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
    routeCourseSend(apiSend);
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('fewer days than the new plan (2 of 3): continues on them, nothing to adjust', async () => {
    routeRenewal(apiFetch, { ...RENEWAL_VIEW, perWeek: 3 });
    openDialog();
    const fewer = { ...RENEWAL_VIEW, perWeek: 3 };
    expect(await screen.findByText(continueText(fewer, C12))).toBeTruthy();
    expect(await sameButton()).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.booking.courseChange.adjustDays })).toBeNull();
  });

  it('more days than the new plan: says so, no «تابِع»; «عدّل الأيام السابقة» opens them to remove one', async () => {
    routeRenewal(apiFetch, { ...RENEWAL_VIEW, perWeek: 1 });
    openDialog();
    expect(await screen.findByText(adjustText({ ...RENEWAL_VIEW, perWeek: 1 }, C12))).toBeTruthy();
    expect(screen.queryByText(continueText(RENEWAL_VIEW, C12))).toBeNull();
    expect(
      screen.queryByRole('button', { name: t.booking.courseChange.continueSameDays }),
    ).toBeNull();
    const adjust = await screen.findByRole('button', { name: t.booking.courseChange.adjustDays });
    await waitFor(() => expect(adjust.hasAttribute('disabled')).toBe(false));
    fireEvent.click(adjust);
    const abrar = await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) });
    await waitFor(() => expect(abrar).toHaveProperty('checked', true));
    next();
    await dayHolds(0, '17:00');
    await dayHolds(3, '19:30');
    expect(startDate()).toHaveProperty('value', '2026-10-11');
    expect(ticked()).toHaveLength(2);
    expect(screen.getAllByText(pickUpToProgress(t.booking, 2, 1) ?? '').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: t.booking.next }).hasAttribute('disabled')).toBe(
      true,
    );
  });

  it('another day count than before: «اختر أيامًا أخرى» opens the picker empty, after the previous course', async () => {
    routeRenewal(apiFetch, { ...RENEWAL_VIEW, perWeek: 3 });
    openDialog();
    fireEvent.click(
      await screen.findByRole('button', { name: t.booking.courseChange.pickOtherDays }),
    );
    fireEvent.click(await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) }));
    next();
    expect(await screen.findByText(t.booking.noDays)).toBeTruthy();
    expect(ticked()).toHaveLength(0);
    expect(startDate()).toHaveProperty('value', '2026-10-11');
    expect(startDate().getAttribute('min')).toBe('2026-10-11');
  });

  it('the previous teacher no longer bookable: said on the choice, «تابِع» disabled, no empty teacher', async () => {
    routeRenewal(apiFetch, RENEWAL_VIEW, [{ ...ABRAR, has_availability: false }]);
    openDialog();
    expect(await screen.findByText(t.booking.courseChange.teacherUnavailable)).toBeTruthy();
    expect((await sameButton()).hasAttribute('disabled')).toBe(true);
    expect(screen.queryByText(ABRAR.display_name_ar)).toBeNull();
  });

  it('not among her teachers at all: the same notice', async () => {
    routeRenewal(apiFetch, RENEWAL_VIEW, []);
    openDialog();
    expect(await screen.findByText(t.booking.courseChange.teacherUnavailable)).toBeTruthy();
    expect((await sameButton()).hasAttribute('disabled')).toBe(true);
  });

  it('«رجوع إلى اختيار الأيام» from the wizard’s first step back to the choice', async () => {
    routeRenewal(apiFetch);
    openDialog();
    const same = await sameButton();
    await waitFor(() => expect(same.hasAttribute('disabled')).toBe(false));
    expect(screen.queryByText(t.booking.courseChange.teacherUnavailable)).toBeNull();
    fireEvent.click(same);
    expect(
      await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.booking.courseChange.backToChoice }));
    expect(await sameButton()).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.booking.courseChange.pickOtherDays }));
    expect(
      await screen.findByRole('button', { name: t.booking.courseChange.backToChoice }),
    ).toBeTruthy();
  });
});
