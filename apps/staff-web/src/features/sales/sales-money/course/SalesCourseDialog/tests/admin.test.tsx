import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ABRAR, next, pickSlot, pickWednesday } from '@/features/teaching/booking/wizard-fixture';
import { t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import {
  COURSE_STUDENT_ID,
  COURSE_SUB,
  COURSE_VIEW,
  routeCourse,
  routeCourseSend,
} from '@/features/sales/sales-money/course/course-fixture';
import { SalesCourseDialog } from '@/features/sales/sales-money/course/SalesCourseDialog/SalesCourseDialog';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import type { SalesCourseView } from '@ab/shared';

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

const ADMIN = '/booking';
const submit = () => screen.getByRole('button', { name: t.booking.submit });
const sentTo = (path: string) =>
  apiSend.mock.calls.filter(([, p]) => p === path).map(([, , b]) => b);

async function bookBothDays(view: SalesCourseView): Promise<void> {
  routeCourse(apiFetch, view, ADMIN);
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
  fireEvent.click(submit());
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
}

describe('the admin books a package’s course days (R-ASST-01, R-SCH-06)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
    routeCourseSend(apiSend, { conflicts: [] }, ADMIN);
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('reads /booking/course, checks and books on /booking with the package, no invoice', async () => {
    await bookBothDays(COURSE_VIEW);
    expect(apiFetch).toHaveBeenCalledWith(`/booking/course?studentId=${COURSE_STUDENT_ID}`);
    expect(apiFetch.mock.calls.some(([p]) => String(p).startsWith('/sales/'))).toBe(false);
    const [body] = sentTo('/booking');
    expect(body).toMatchObject({
      studentIds: [COURSE_STUDENT_ID],
      subscriptionId: COURSE_SUB.id,
      kind: 'package',
      byday: [0, 3],
    });
    expect(body).not.toHaveProperty('invoice');
    expect(sentTo('/booking/check').at(-1)).toMatchObject({ subscriptionId: COURSE_SUB.id });
    expect(sentTo('/sales/booking')).toHaveLength(0);
    expect(sentTo('/sales/booking/course/draft')).toHaveLength(0);
    expect(screen.queryByRole('button', { name: t.inbox.subscription.backToChat })).toBeNull();
  });

  it('a custom lesson count (no days a week) is not blocked for the admin', async () => {
    const custom = { ...COURSE_SUB, package: null, lessons_total: 12 };
    await bookBothDays({ ...COURSE_VIEW, subscription: custom, perWeek: null });
    expect(screen.queryByText(t.booking.courseBlocked.custom_count_admin)).toBeNull();
    expect(sentTo('/booking')[0]).toMatchObject({ subscriptionId: custom.id, byday: [0, 3] });
  });

  it('a running course or no active package says why, without the wizard', async () => {
    routeCourse(apiFetch, { ...COURSE_VIEW, blocked: 'subscription_required' }, ADMIN);
    renderWithClient(
      <SalesCourseDialog studentId={COURSE_STUDENT_ID} onClose={vi.fn()} mode="admin" />,
    );
    const text = t.booking.courseBlockedAdmin.subscription_required;
    expect(await screen.findByText(text)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.booking.next })).toBeNull();
  });
});
