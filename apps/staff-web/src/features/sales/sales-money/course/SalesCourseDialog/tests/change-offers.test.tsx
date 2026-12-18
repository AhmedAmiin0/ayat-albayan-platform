import { counted } from '@ab/core';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHECK, routeChangeSend } from '@/features/teaching/booking/course-change/change-fixture';
import { ABRAR, pickDay } from '@/features/teaching/booking/wizard-fixture';
import { t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import {
  COURSE_STUDENT_ID,
  COURSE_VIEW,
  NEXT_SUN_LATER,
  PREVIOUS,
  RENEWAL_VIEW,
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

describe('«تغيير أيام الحلقات» offered beside each sales choice', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('a course booked ahead offers the change instead of only the refusal, from its own first week, then saves it here', async () => {
    routeRenewal(apiFetch, RUNNING);
    routeChangeSend(apiSend, CHECK);
    openDialog();
    // Booked ahead: it has not started yet, so it is not called running.
    expect(await screen.findByText(t.booking.courseChange.upcoming)).toBeTruthy();
    expect(screen.queryByText(t.booking.courseBlocked.course_exists)).toBeNull();
    fireEvent.click(await changeButton());
    const sunday = t.courseDays.timeFor.replace('{day}', t.enums.weekday[0]);
    const row = within(await screen.findByRole('region', { name: sunday }));
    const at = t.booking.dayAt.replace('{day}', t.enums.weekday[0]).replace('{time}', '5:00 م');
    // Signed out here, the viewer reads the device zone: the title may add the course city.
    expect(row.getByText(at, { exact: false })).toBeTruthy();
    expect(screen.getByLabelText(t.courseDays.startDate)).toHaveProperty('value', '2026-10-11');
    await pickDay(0, '18:00');
    fireEvent.click(screen.getByRole('button', { name: t.booking.next }));
    expect(await screen.findByText(counted(t.booking.courseChange.remaining, 5))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.booking.courseChange.submit }));
    expect(await screen.findByText(t.booking.courseChange.done)).toBeTruthy();
    const body = {
      subscriptionId: PREVIOUS.subscriptionId,
      startsOn: '2026-10-11',
      startsAt: NEXT_SUN_LATER,
    };
    expect(apiSend).toHaveBeenCalledWith(
      'POST',
      '/sales/booking/course/change',
      expect.objectContaining(body),
    );
  });

  it('a course_exists view without the course to change keeps the refusal', async () => {
    routeRenewal(apiFetch, { ...RUNNING, current: null });
    openDialog();
    expect(await screen.findByText(t.booking.courseBlocked.course_exists)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.booking.courseChange.changeDays })).toBeNull();
  });

  it('a renewal with a course to change offers it beside «تابِع بنفس الأيام», and back from the form', async () => {
    routeRenewal(apiFetch, { ...RENEWAL_VIEW, current: CURRENT });
    openDialog();
    expect(
      await screen.findByRole('button', { name: t.booking.courseChange.continueSameDays }),
    ).toBeTruthy();
    fireEvent.click(await changeButton());
    expect(await screen.findByText(t.booking.courseChange.pickNew)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.booking.back }));
    expect(
      await screen.findByRole('button', { name: t.booking.courseChange.continueSameDays }),
    ).toBeTruthy();
  });

  it('a bookable course with a course to change offers it beside the wizard', async () => {
    routeRenewal(apiFetch, { ...COURSE_VIEW, current: CURRENT });
    openDialog();
    expect(
      await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) }),
    ).toBeTruthy();
    fireEvent.click(await changeButton());
    expect(await screen.findByText(t.booking.courseChange.pickNew)).toBeTruthy();
  });
});
