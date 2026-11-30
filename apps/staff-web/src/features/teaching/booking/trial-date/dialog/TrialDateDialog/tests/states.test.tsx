import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { ApiError, t } from '@ab/web-kit';
import { ABRAR, next, NOOR, STUDENT_ID } from '@/features/teaching/booking/wizard-fixture';
import { TrialDateDialog } from '@/features/teaching/booking/trial-date/dialog/TrialDateDialog/TrialDateDialog';
import {
  history,
  routeTrialFetch,
  routeTrialSend,
  row,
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
const historyCalls = () =>
  apiFetch.mock.calls.filter(([p]) => String(p).startsWith('/booking/trial-dates')).length;
const open = () =>
  renderWithClient(<TrialDateDialog student={STUDENT} mode="admin" onClose={vi.fn()} />);

describe('TrialDateDialog states (PR #164 review)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('a failed history read says so, with «حاول مرة أخرى» that reads it again', async () => {
    apiFetch.mockRejectedValue(new ApiError(500, { code: 'internal' }));
    open();
    expect(await screen.findByText(t.trialDate.loadError)).toBeTruthy(); // the history itself stays collapsed
    const before = historyCalls();
    fireEvent.click(screen.getByRole('button', { name: t.trialDate.retry }));
    await waitFor(() => expect(historyCalls()).toBeGreaterThan(before));
  });

  it('no «اخترنا معلم/ة آخر حلقة» note when that teacher is not in the list (not preselected)', async () => {
    const away = { id: '4b1d2c3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e', name: NOOR.display_name_ar };
    const last = row({ teacher: away });
    routeTrialFetch(apiFetch, { base: '/booking', history: history({ items: [last] }) });
    open();
    await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) });
    expect(screen.queryByText(t.trialDate.lastTeacher)).toBeNull();
  });

  it('a failed pick (trial_changed) reads the history again', async () => {
    routeTrialFetch(apiFetch, { base: '/booking', history: history() });
    routeTrialSend(apiSend, {
      base: '/booking',
      answers: [new ApiError(409, { code: 'trial_changed' })],
    });
    open();
    const abrar = await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) });
    await waitFor(() => expect(abrar).toHaveProperty('checked', true));
    next();
    next(); // The last trial's length is kept.
    const sunday = await screen.findByRole('region', {
      name: new RegExp(`^${t.enums.weekday[0]} `),
    });
    fireEvent.click(within(sunday).getByRole('button', { name: /5:00 م/ }));
    next();
    const before = historyCalls();
    fireEvent.click(screen.getByRole('button', { name: t.trialDate.submit }));
    await screen.findByText(t.booking.error.trial_changed);
    await waitFor(() => expect(historyCalls()).toBeGreaterThan(before));
  });
});
