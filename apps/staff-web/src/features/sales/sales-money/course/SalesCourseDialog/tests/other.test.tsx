import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ABRAR, next } from '@/features/teaching/booking/wizard-fixture';
import { t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import {
  COURSE_STUDENT_ID,
  COURSE_VIEW,
  RENEWAL_VIEW,
  routeCourseSend,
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

const openDialog = () =>
  renderWithClient(<SalesCourseDialog studentId={COURSE_STUDENT_ID} onClose={vi.fn()} />);
const startDate = () => screen.getByLabelText(t.courseDays.startDate);
const sundayRow = () =>
  screen.findByRole('region', { name: t.courseDays.timeFor.replace('{day}', t.enums.weekday[0]) });

/** The preselected teacher, then on to the slot step. */
async function toSlotStep(): Promise<void> {
  const abrar = await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) });
  await waitFor(() => expect(abrar).toHaveProperty('checked', true));
  next();
}

describe('«اختر أيامًا أخرى» and the first course (owner 2026-10-18)', () => {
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

  it('the empty picker with the student’s teacher, still opening on the new course’s week', async () => {
    routeRenewal(apiFetch, { ...RENEWAL_VIEW, student: COURSE_VIEW.student });
    openDialog();
    fireEvent.click(
      await screen.findByRole('button', { name: t.booking.courseChange.pickOtherDays }),
    );
    await toSlotStep();
    // No day picked; the start date from the day the new course opens (after the previous one).
    expect(await screen.findByText(t.booking.noDays)).toBeTruthy();
    expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0);
    expect(startDate()).toHaveProperty('value', '2026-10-11');
    expect(startDate().getAttribute('min')).toBe('2026-10-11');
    expect(screen.queryByText(t.booking.seriesFree)).toBeNull();
  });

  it('no previous course: no choice, straight to the wizard', async () => {
    routeRenewal(apiFetch, COURSE_VIEW);
    openDialog();
    expect(
      await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) }),
    ).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: t.booking.courseChange.continueSameDays }),
    ).toBeNull();
  });

  it('a time busy in a later week of the course cannot be picked by sales; a free one can', async () => {
    routeRenewal(apiFetch, COURSE_VIEW);
    openDialog();
    await toSlotStep();
    fireEvent.click(await screen.findByRole('checkbox', { name: t.enums.weekday[0] }));
    const row = within(await sundayRow());
    fireEvent.click(row.getByRole('button', { name: new RegExp(`^${t.courseDays.partOfDay.evening}`) }));
    // Sunday 17:30 is busy on 18 October and 1 November (WEEKLY_SEEDS).
    const busy = await row.findByRole('radio', { name: /^5:30 م/ });
    expect(busy.hasAttribute('disabled')).toBe(true);
    expect(row.getByRole('radio', { name: /^5:00 م/ }).hasAttribute('disabled')).toBe(false);
  });
});
