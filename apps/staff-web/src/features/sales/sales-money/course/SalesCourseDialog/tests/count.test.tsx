import { counted } from '@ab/core';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ABRAR, next, pickSlot, pickWednesday } from '@/features/teaching/booking/wizard-fixture';
import { dateLabel } from '@/features/teaching/schedule';
import { t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import {
  COURSE_STUDENT_ID,
  routeCourse,
  routeCourseSend,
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
vi.mock('@/features/people/auth', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePermissions: () => ({ permissions: [], can: () => false }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const nextButton = () => screen.getByRole('button', { name: t.booking.next });
const submit = () => screen.getByRole('button', { name: t.booking.submit });

/** Open the dialog, wait for the preselected teacher, then on to the slot step (its Sunday 17:00 picked). */
async function toSlotStep(): Promise<void> {
  renderWithClient(<SalesCourseDialog studentId={COURSE_STUDENT_ID} onClose={vi.fn()} />);
  const abrar = await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) });
  await waitFor(() => expect(abrar).toHaveProperty('checked', true));
  await pickSlot();
}

describe('the assistant’s course: one up to the plan’s days, each with its time', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
    routeCourse(apiFetch);
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('one day of two is enough, with the note; two days review with their times and end', async () => {
    routeCourseSend(apiSend);
    await toSlotStep();
    expect(screen.getByText(counted(t.booking.pickUpToNDays, 2))).toBeTruthy();
    expect(screen.getByText(t.booking.fewerDaysNote)).toBeTruthy();
    expect(await screen.findByText(t.booking.seriesFree)).toBeTruthy();
    expect(nextButton().hasAttribute('disabled')).toBe(false);
    await pickWednesday();
    await waitFor(() => expect(screen.queryByText(t.booking.fewerDaysNote)).toBeNull());
    expect(await screen.findByText(t.booking.seriesFree)).toBeTruthy();
    expect(nextButton().hasAttribute('disabled')).toBe(false);
    next();

    const review = within(screen.getByRole('region', { name: t.booking.steps.review }));
    expect(
      review.getByText(
        t.booking.dayAt.replace('{day}', t.enums.weekday[0]).replace('{time}', '5:00 م'),
      ),
    ).toBeTruthy();
    expect(
      review.getByText(
        t.booking.dayAt.replace('{day}', t.enums.weekday[3]).replace('{time}', '7:30 م'),
      ),
    ).toBeTruthy();
    expect(
      review.getByText(counted(t.booking.courseEnds, 8).replace('{date}', dateLabel('2026-10-28'))),
    ).toBeTruthy();
    expect(review.queryByText(t.booking.meetingLink)).toBeNull();
    expect(review.queryByText(t.booking.invoice.label)).toBeNull();

    await waitFor(() => expect(submit().hasAttribute('disabled')).toBe(false));
    fireEvent.click(submit());
    expect(await screen.findByText(t.booking.booked)).toBeTruthy();
    const body = apiSend.mock.calls.find(([, path]) => path === '/sales/booking')?.[2];
    expect(body).toMatchObject({
      studentIds: [COURSE_STUDENT_ID],
      kind: 'package',
      package: '8',
      durationMin: 45,
      byday: [0, 3],
      startTimeLocal: '17:00',
      dayTimes: [{ weekday: 3, startTimeLocal: '19:30' }],
      meetingLink: null,
    });
    expect(body).not.toHaveProperty('invoice');
    expect(body).not.toHaveProperty('override');
    expect(body).not.toHaveProperty('subscriptionId');
    // No invoice to show and no second subscription to offer.
    expect(apiFetch.mock.calls.some(([path]) => String(path).includes('invoice'))).toBe(false);
    expect(screen.queryByRole('button', { name: t.inbox.subscription.make })).toBeNull();
  });

  it('one day a week books the same 8 lessons over 8 weeks: Sundays to 22 November', async () => {
    routeCourseSend(apiSend);
    await toSlotStep();
    await waitFor(() => expect(nextButton().hasAttribute('disabled')).toBe(false));
    next();
    const review = within(screen.getByRole('region', { name: t.booking.steps.review }));
    const ends = counted(t.booking.courseEnds, 8).replace('{date}', dateLabel('2026-11-22'));
    expect(review.getByText(ends)).toBeTruthy();
    await waitFor(() => expect(submit().hasAttribute('disabled')).toBe(false));
    fireEvent.click(submit());
    expect(await screen.findByText(t.booking.booked)).toBeTruthy();
    const body = apiSend.mock.calls.find(([, path]) => path === '/sales/booking')?.[2];
    expect(body).toMatchObject({ byday: [0], startTimeLocal: '17:00', startsOn: '2026-10-04' });
    expect(body).not.toHaveProperty('dayTimes');
  });

  it('a day with no time yet: no day is kept half-picked, «التالي» waits; unticking it goes on', async () => {
    routeCourseSend(apiSend);
    await toSlotStep();
    expect(await screen.findByText(t.booking.seriesFree)).toBeTruthy();
    const wednesday = { name: t.enums.weekday[3] };
    fireEvent.click(screen.getByRole('checkbox', wednesday));
    await waitFor(() => expect(nextButton().hasAttribute('disabled')).toBe(true));
    expect(screen.queryByText(t.booking.seriesFree)).toBeNull(); // no picks, so no series check
    expect(screen.getByText(t.booking.pickDayTimes)).toBeTruthy();
    fireEvent.click(screen.getByRole('checkbox', wednesday));
    expect(await screen.findByText(t.booking.seriesFree)).toBeTruthy();
    expect(nextButton().hasAttribute('disabled')).toBe(false);
  });
});
