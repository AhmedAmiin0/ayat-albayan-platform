import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { t, ApiError } from '@ab/web-kit';
import { BookingModeContext } from '@/features/teaching/booking/mode';
import {
  CHANGE_VIEW,
  CHECK,
  COURSE,
  NOW,
  routeChange,
  routeChangeSend,
  swapSundayForMonday,
} from '@/features/teaching/booking/course-change/change-fixture';
import { CourseChangeForm } from '@/features/teaching/booking/course-change/CourseChangeForm/CourseChangeForm';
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

const day = (n: 0 | 1 | 3) =>
  screen.findByRole('region', {
    name: t.courseDays.timeFor.replace('{day}', t.enums.weekday[n]),
  });
const SUNDAY_ROW = t.courseDays.timeFor.replace('{day}', t.enums.weekday[0]);
const dayAt = (n: 0 | 3, time: string) =>
  t.booking.dayAt.replace('{day}', t.enums.weekday[n]).replace('{time}', time);

async function openSales(onDone = vi.fn()) {
  renderWithClient(
    <BookingModeContext.Provider value="sales">
      <CourseChangeForm view={CHANGE_VIEW} onDone={onDone} />
    </BookingModeContext.Provider>,
  );
  return onDone;
}

describe('«تغيير أيام الحلقات»: pick, review, save (owner 2026-10-18)', () => {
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

  it('opens with the current days picked, the course’s own lessons not busy (excludeCourse)', async () => {
    await openSales();
    expect(within(await day(0)).getByText(dayAt(0, '5:00 م'))).toBeTruthy();
    expect(within(await day(3)).getByText(dayAt(3, '7:30 م'))).toBeTruthy();
    // The course's own Sunday lessons are left out of the read, so its time reads free.
    const sunday = within(screen.getByRole('region', { name: SUNDAY_ROW }));
    await waitFor(() => expect(sunday.getByText(t.courseDays.status.free)).toBeTruthy());
    const weekly = apiFetch.mock.calls
      .map(([p]) => String(p))
      .find((p) => p.startsWith('/sales/booking/weekly-slots'));
    expect(weekly).toContain(`excludeCourse=${COURSE.subscriptionId}`);
    expect(weekly).toContain(`studentIds=${CHANGE_VIEW.student.id}`);
  });

  it('unchanged days are not held on the client: the series check refuses them with no_change, by its text', async () => {
    apiSend.mockRejectedValue(new ApiError(400, { code: 'no_change' }));
    await openSales();
    await day(0);
    fireEvent.click(screen.getByRole('button', { name: t.booking.next }));
    expect(await screen.findByText(t.booking.error.no_change)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.booking.changeSlot })).toBeTruthy();
  });

  it('after the save the still-mounted check is not asked again (it would answer no_change)', async () => {
    let checks = 0;
    apiSend.mockImplementation((_m: string, path: string) => {
      if (!path.endsWith('/change/check'))
        return Promise.resolve({
          subscriptionId: COURSE.subscriptionId,
          ruleIds: ['9a1b2c3d-0000-4000-8000-000000000009'],
          endsOn: CHECK.endsOn,
        });
      checks += 1;
      return checks === 1
        ? Promise.resolve(CHECK)
        : Promise.reject(new ApiError(400, { code: 'no_change' }));
    });
    const onDone = await openSales();
    await swapSundayForMonday();
    fireEvent.click(screen.getByRole('button', { name: t.booking.next }));
    fireEvent.click(await screen.findByRole('button', { name: t.booking.courseChange.submit }));
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(t.booking.courseChange.done));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(checks).toBe(1);
    expect(screen.queryByText(t.booking.error.no_change)).toBeNull();
  });

  it('a refused save names its code (400 no_change), never a generic retry', async () => {
    routeChangeSend(apiSend, CHECK, [new ApiError(400, { code: 'no_change' })]);
    await openSales();
    await swapSundayForMonday();
    fireEvent.click(screen.getByRole('button', { name: t.booking.next }));
    fireEvent.click(await screen.findByRole('button', { name: t.booking.courseChange.submit }));
    expect(await screen.findByText(t.booking.error.no_change)).toBeTruthy();
    expect(screen.queryByText(t.common.error)).toBeNull();
  });
});
