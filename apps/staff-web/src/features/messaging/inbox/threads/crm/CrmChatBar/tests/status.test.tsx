import { ApiError, t } from '@ab/web-kit';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { aState, showBar, writesAnswer, writesTo } from './bar-setup';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const A = t.crm.inbox.actions;
const S = t.crm.inbox.screen;
const CLOSER = ['inbox.read' as const, 'inbox.close' as const];

afterEach(() => mockApi.reset());

describe('the chat status: close, snooze, reopen', () => {
  it('pending reads «بانتظار الرد»; «إنهاء المحادثة» closes it', async () => {
    writesAnswer(mockApi, aState({ status: 'closed' }));
    showBar({ api: mockApi, state: aState(), keys: CLOSER });
    expect(await screen.findByText(t.crm.inbox.status.pending)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: A.close }));
    await waitFor(() => expect(writesTo(mockApi, 'status')[0]?.body).toEqual({ action: 'close' }));
    expect(await screen.findByRole('button', { name: A.reopen })).toBeTruthy();
  });

  it('a snooze is picked from presets and ends that long after the server time', async () => {
    writesAnswer(mockApi, aState({ status: 'snoozed', snoozed_until: '2026-12-18T09:00:00.000Z' }));
    showBar({ api: mockApi, state: aState({ status: 'open' }), keys: CLOSER });
    const pick = await screen.findByRole('combobox', { name: A.snooze });
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(
      expect.arrayContaining([S.snooze.hour, S.snooze.day, S.snooze.week]),
    );
    fireEvent.change(pick, { target: { value: 'hour' } });
    await waitFor(() =>
      expect(writesTo(mockApi, 'status')[0]?.body).toEqual({
        action: 'snooze',
        until: '2026-12-18T09:00:00.000Z',
      }),
    );
    expect(await screen.findByText(/مؤجلة حتى/)).toBeTruthy();
  });

  it('a closed chat offers only «إعادة فتح», which reopens it', async () => {
    writesAnswer(mockApi, aState({ status: 'open' }));
    showBar({ api: mockApi, state: aState({ status: 'closed' }), keys: CLOSER });
    fireEvent.click(await screen.findByRole('button', { name: A.reopen }));
    expect(screen.queryByRole('button', { name: A.close })).toBeNull();
    await waitFor(() => expect(writesTo(mockApi, 'status')[0]?.body).toEqual({ action: 'reopen' }));
  });

  it('a refused change (409) is said in words', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'status_change_refused' })));
    showBar({ api: mockApi, state: aState(), keys: CLOSER });
    fireEvent.click(await screen.findByRole('button', { name: A.close }));
    expect(await screen.findByText(S.statusRefused)).toBeTruthy();
  });

  it('without inbox.close the status shows and nothing changes it', async () => {
    showBar({ api: mockApi, state: aState(), keys: ['inbox.read'] });
    expect(await screen.findByText(t.crm.inbox.status.pending)).toBeTruthy();
    expect(screen.queryByRole('button', { name: A.close })).toBeNull();
    expect(screen.queryByRole('combobox', { name: A.snooze })).toBeNull();
  });
});
