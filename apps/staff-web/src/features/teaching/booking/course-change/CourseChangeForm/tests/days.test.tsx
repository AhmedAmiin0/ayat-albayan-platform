import { counted } from '@ab/core';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { dateLabel } from '@/features/teaching/schedule';
import { t, ApiError, locale } from '@ab/web-kit';
import { BookingModeContext } from '@/features/teaching/booking/mode';
import {
  CHANGE_VIEW,
  changeBodies,
  CHECK,
  COURSE,
  MON,
  NOW,
  routeChange,
  routeChangeSend,
  swapSundayForMonday,
} from '@/features/teaching/booking/course-change/change-fixture';
import {
  currentDaysText,
  newDaysText,
} from '@/features/teaching/booking/course-change/change-text';
import { CourseChangeForm } from '@/features/teaching/booking/course-change/CourseChangeForm/CourseChangeForm';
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

const day = (n: 0 | 1 | 3) =>
  screen.findByRole('region', { name: new RegExp(`^${t.enums.weekday[n]} `) });

const removeDay = (n: 0 | 3) => t.booking.removeDay.replace('{day}', t.enums.weekday[n]);
const nextShut = () =>
  screen.getByRole('button', { name: t.booking.next }).hasAttribute('disabled');

async function openSales(onDone = vi.fn()) {
  renderWithClient(
    <BookingModeContext.Provider value="sales">
      <CourseChangeForm view={CHANGE_VIEW} onDone={onDone} />
    </BookingModeContext.Provider>,
  );
  return onDone;
}

describe('«تغيير أيام الحلقات»: the review of new days and a failed check', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(NOW));
    routeChange(apiFetch);
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('tapping another time that day replaces it; the review shows what is left and the new last lesson', async () => {
    routeChangeSend(apiSend, CHECK);
    const onDone = await openSales();
    // Monday 18:00 instead of Sunday: three days until Sunday is removed.
    fireEvent.click(within(await day(1)).getByRole('button', { name: /6:00 م/ }));
    expect(screen.getByRole('button', { name: t.booking.next }).hasAttribute('disabled')).toBe(
      true,
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: t.booking.removeDay.replace('{day}', t.enums.weekday[0]),
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: t.booking.next }));
    const status = await screen.findByRole('status');
    expect(within(status).getByText(counted(t.booking.courseChange.remaining, 5))).toBeTruthy();
    const lines = within(status)
      .getAllByRole('listitem')
      .map((li) => li.textContent);
    const newDays = newDaysText(
      {
        byday: [1, 3],
        startTimeLocal: '18:00',
        dayTimes: [{ weekday: 3, startTimeLocal: '19:30' }],
      },
      COURSE.tz,
      C12,
    );
    // The current and the new days together, above what is left and the new end.
    expect(lines.slice(0, 3)).toEqual([
      currentDaysText(COURSE.days, COURSE.tz, C12),
      newDays,
      counted(t.booking.courseChange.remaining, 5),
    ]);
    expect(
      screen.getByText(t.booking.courseChange.newEnd.replace('{date}', dateLabel('2026-10-21'))),
    ).toBeTruthy();
    const checked = apiSend.mock.calls.find(
      ([, path]) => path === '/sales/booking/course/change/check',
    );
    expect(checked?.[2]).toMatchObject({
      subscriptionId: COURSE.subscriptionId,
      byday: [1, 3],
      startsAt: MON,
    });
    fireEvent.click(screen.getByRole('button', { name: t.booking.courseChange.submit }));
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(t.booking.courseChange.done));
    const [body] = changeBodies(apiSend);
    expect(body).toMatchObject({
      byday: [1, 3],
      startsAt: MON,
      clientRequestId: expect.any(String),
    });
    expect(apiSend).toHaveBeenCalledWith('POST', '/sales/booking/course/change', body);
  });

  it('one day of two goes on with the fewer-days note; none asks once, next shut', async () => {
    await openSales();
    fireEvent.click(await screen.findByRole('button', { name: removeDay(0) }));
    expect(screen.getByText(t.booking.fewerDaysNote)).toBeTruthy();
    expect(nextShut()).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: removeDay(3) }));
    expect(screen.getAllByText(counted(t.booking.pickUpToNDays, 2))).toHaveLength(1);
    expect(nextShut()).toBe(true);
  });

  it('a failed check names the error with «اختر موعدًا آخر» back to the grid', async () => {
    apiSend.mockRejectedValue(new ApiError(409, { code: 'course_finished' }));
    await openSales();
    await swapSundayForMonday();
    fireEvent.click(screen.getByRole('button', { name: t.booking.next }));
    expect(await screen.findByText(t.booking.error.course_finished)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.booking.changeSlot }));
    expect(await day(0)).toBeTruthy();
  });
});
