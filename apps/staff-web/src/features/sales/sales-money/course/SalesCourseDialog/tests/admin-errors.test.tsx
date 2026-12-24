import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ABRAR,
  next,
  pickSlot,
  pickWednesday,
  SLOT,
} from '@/features/teaching/booking/wizard-fixture';
import { ApiError, t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import {
  BOOKED,
  COURSE_STUDENT_ID,
  routeCourse,
} from '@/features/sales/sales-money/course/course-fixture';
import { SalesCourseDialog } from '@/features/sales/sales-money/course/SalesCourseDialog/SalesCourseDialog';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { z } from 'zod';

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

const CLASH = { kind: 'teacher_busy', startsAt: SLOT, endsAt: SLOT };
const submit = () => screen.getByRole('button', { name: t.booking.submit });
const requestSchema = z.looseObject({ clientRequestId: z.string() });
const bookings = () =>
  apiSend.mock.calls.filter(([, p]) => p === '/booking').map(([, , b]) => requestSchema.parse(b));

/** Answers the check clean and each POST /booking with the next of `answers`. */
function routeSends(...answers: (() => Promise<unknown>)[]): void {
  apiSend.mockImplementation((_m: string, path: string) =>
    path === '/booking/check'
      ? Promise.resolve({ conflicts: [] })
      : (answers.shift() ?? (() => Promise.resolve(BOOKED)))(),
  );
}

async function toReview(): Promise<void> {
  routeCourse(apiFetch, undefined, '/booking');
  renderWithClient(
    <SalesCourseDialog studentId={COURSE_STUDENT_ID} onClose={vi.fn()} mode="admin" />,
  );
  const abrar = await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) });
  await waitFor(() => expect(abrar).toHaveProperty('checked', true));
  await pickSlot();
  await pickWednesday();
  await screen.findByText(t.booking.seriesFree);
  next();
  await waitFor(() => expect(submit().hasAttribute('disabled')).toBe(false));
}

describe('the admin’s course booking: clashes and repeats', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('a 409 conflict shows the clash and the way back to the days, never an override', async () => {
    routeSends(() => Promise.reject(new ApiError(409, { code: 'conflict', conflicts: [CLASH] })));
    await toReview();
    fireEvent.click(submit());
    expect(await screen.findByText(t.booking.conflictTitle)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.booking.override })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.booking.changeSlot }));
    expect(await screen.findByRole('region', { name: t.booking.steps.slot })).toBeTruthy();
  });

  it('a double click books once: the button is busy while the booking runs', async () => {
    let release: (value: unknown) => void = () => undefined;
    routeSends(() => new Promise((resolve) => (release = resolve)));
    await toReview();
    fireEvent.click(submit());
    const busy = await screen.findByRole('button', { name: t.booking.submitting });
    expect(busy.hasAttribute('disabled')).toBe(true);
    fireEvent.click(busy);
    expect(bookings()).toHaveLength(1);
    release(BOOKED);
    expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  });

  it('a retry after a failure sends the same clientRequestId', async () => {
    routeSends(() => Promise.reject(new ApiError(500, { code: 'internal' })));
    await toReview();
    fireEvent.click(submit());
    await waitFor(() => expect(submit().hasAttribute('disabled')).toBe(false));
    fireEvent.click(submit());
    expect(await screen.findByText(t.booking.booked)).toBeTruthy();
    const [first, second] = bookings();
    expect(bookings()).toHaveLength(2);
    expect(second?.clientRequestId).toBe(first?.clientRequestId);
  });
});
