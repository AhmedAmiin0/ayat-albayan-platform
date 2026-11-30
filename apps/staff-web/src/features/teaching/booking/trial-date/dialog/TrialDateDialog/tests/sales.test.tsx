import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { ApiError, t } from '@ab/web-kit';
import { ABRAR, next, SLOT, STUDENT_ID } from '@/features/teaching/booking/wizard-fixture';
import { TrialDateDialog } from '@/features/teaching/booking/trial-date/dialog/TrialDateDialog/TrialDateDialog';
import {
  history,
  routeTrialFetch,
  routeTrialSend,
  row,
  sentTo,
} from '@/features/teaching/booking/trial-date/trial-fixture';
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

const STUDENT = { id: STUDENT_ID, name: 'سهيلة', code: 'AB-0183' };
const BASE = '/sales/booking';
const DONE = {
  lesson_id: '8e3f0a4d-5f6a-4b7c-8d9e-0f1a2b3c4d5e',
  starts_at: SLOT,
  ends_at: SLOT,
  teacher_id: ABRAR.id,
  moved_from_id: null,
};
const CONFLICT = new ApiError(409, {
  code: 'conflict',
  conflicts: [{ kind: 'teacher_busy', startsAt: SLOT, endsAt: SLOT }],
});

async function toReview(answers: unknown[]) {
  // No upcoming trial (the last one was missed): a new trial lesson.
  routeTrialFetch(apiFetch, {
    base: BASE,
    history: history({ upcoming_id: null, items: [row({ outcome: 'absent' })] }),
  });
  routeTrialSend(apiSend, { base: BASE, answers });
  renderWithClient(<TrialDateDialog student={STUDENT} mode="sales" onClose={vi.fn()} />);
  const abrar = await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) });
  await waitFor(() => expect(abrar).toHaveProperty('checked', true));
  next();
  next(); // The last trial's length is kept.
  const sunday = await screen.findByRole('region', { name: new RegExp(`^${t.enums.weekday[0]} `) });
  fireEvent.click(within(sunday).getByRole('button', { name: /5:00 م/ }));
  next();
}

describe('TrialDateDialog, sales (R-ASST-01)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('reads her routes and books a new trial through /sales/booking/trial-date', async () => {
    await toReview([DONE]);
    expect(apiFetch).toHaveBeenCalledWith(`${BASE}/trial-dates?studentId=${STUDENT_ID}`);
    expect(screen.getByText(t.trialDate.newLesson)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.trialDate.submit }));
    expect(await screen.findByText(t.trialDate.done)).toBeTruthy();
    expect(sentTo(apiSend, `${BASE}/trial-date`)[0]).toMatchObject({
      studentIds: [STUDENT_ID],
      kind: 'trial',
      teacherId: ABRAR.id,
    });
    expect(sentTo(apiSend, '/booking/trial-date')).toHaveLength(0);
  });

  it('never books over a clash: only «اختر موعدًا آخر»', async () => {
    await toReview([CONFLICT]);
    fireEvent.click(screen.getByRole('button', { name: t.trialDate.submit }));
    expect(await screen.findByRole('button', { name: t.booking.changeSlot })).toBeTruthy();
    expect(screen.queryByLabelText(t.booking.overrideReason)).toBeNull();
  });

  it('shows the history behind «عرض المواعيد» with its count', async () => {
    await toReview([]);
    expect(screen.getByText('موعد واحد')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.trialDate.showHistory }));
    expect(
      within(screen.getByTestId('trial-date-history')).getByText(t.trialDate.outcome.absent),
    ).toBeTruthy();
  });

  it('her own meeting link goes with the new date (owner 2026-11-02)', async () => {
    await toReview([DONE]);
    const link = screen.getByLabelText(t.booking.meetingLink);
    fireEvent.change(link, { target: { value: 'https://meet.jit.si/ab-trial' } });
    fireEvent.click(screen.getByRole('button', { name: t.trialDate.submit }));
    expect(await screen.findByText(t.trialDate.done)).toBeTruthy();
    const [body] = sentTo(apiSend, `${BASE}/trial-date`);
    expect(body).toMatchObject({ meetingLink: 'https://meet.jit.si/ab-trial', durationMin: 45 });
    expect(sentTo(apiSend, `${BASE}/trial-date/check`).every((b) => !b.meetingLink)).toBe(true);
  });
});
