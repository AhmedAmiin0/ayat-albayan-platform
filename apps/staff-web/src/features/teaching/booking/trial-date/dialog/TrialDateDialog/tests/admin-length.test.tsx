import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { t } from '@ab/web-kit';
import { next } from '@/features/teaching/booking/wizard-fixture';
import { TrialDateDialog } from '@/features/teaching/booking/trial-date/dialog/TrialDateDialog/TrialDateDialog';
import {
  history,
  routeTrialFetch,
  routeTrialSend,
  row,
  sentTo,
  UPCOMING_ID,
} from '@/features/teaching/booking/trial-date/trial-fixture';
import { DONE, STUDENT } from './admin-fixture';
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

describe('TrialDateDialog, admin: who may move and the trial length', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('a subscriber gets the reason, no wizard', async () => {
    routeTrialFetch(apiFetch, {
      base: '/booking',
      history: history({ allowed: false, status: 'active' }),
    });
    renderWithClient(<TrialDateDialog student={STUDENT} mode="admin" onClose={vi.fn()} />);
    expect(await screen.findByText(t.trialDate.notAllowed)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.booking.next })).toBeNull();
  });

  it('the length step keeps the last trial’s length and a new one reaches the body', async () => {
    const items = [row({ lesson_id: UPCOMING_ID, ends_at: '2026-10-05T15:00:00.000Z' })];
    routeTrialFetch(apiFetch, { base: '/booking', history: history({ items }) });
    routeTrialSend(apiSend, { base: '/booking', answers: [DONE] });
    renderWithClient(<TrialDateDialog student={STUDENT} mode="admin" onClose={vi.fn()} />);
    await screen.findByText(t.trialDate.lastTeacher);
    next();
    const length = await screen.findByLabelText(t.booking.pickDuration);
    expect(length).toHaveProperty('value', '60');
    fireEvent.change(length, { target: { value: '30' } });
    next();
    const sunday = await screen.findByRole('region', {
      name: new RegExp(`^${t.enums.weekday[0]} `),
    });
    fireEvent.click(within(sunday).getByRole('button', { name: /5:00 م/ }));
    next();
    fireEvent.click(screen.getByRole('button', { name: t.trialDate.submit }));
    await screen.findByText(t.trialDate.doneMoved);
    expect(sentTo(apiSend, '/booking/trial-date')[0]).toMatchObject({ durationMin: 30 });
  });
});
