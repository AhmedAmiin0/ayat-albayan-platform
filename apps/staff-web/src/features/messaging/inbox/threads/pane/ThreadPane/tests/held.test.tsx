import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { HANDED } from './messages-fixture';
import { bubble, renderThread as renderWith } from './messages-harness';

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

const renderThread = () => renderWith(apiFetch);

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('message log: held and waiting rows (R-MSG-05, R-MSG-03)', () => {
  it('a held row asks «بعتّها؟» from its own state; yes = sent by hand, and the answer shows', async () => {
    renderThread();
    await screen.findByRole('log');
    const held = bubble('رسالة باليد');
    const ask = held.getByRole('group', { name: t.messages.markSentManually });
    expect(within(ask).getByText(t.messages.handedOff)).toBeTruthy();
    expect(held.queryByRole('button', { name: t.messages.retry })).toBeNull();
    apiSend.mockResolvedValue({ ...HANDED, status: 'sent_manually' });
    fireEvent.click(within(ask).getByRole('button', { name: t.messages.markSentManually }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('POST', `/messages/${HANDED.id}/sent-manually`),
    );
    await waitFor(() =>
      expect(held.queryByRole('group', { name: t.messages.markSentManually })).toBeNull(),
    );
  });

  it('a held row: no = back to the queue', async () => {
    renderThread();
    await screen.findByRole('log');
    const ask = bubble('رسالة باليد').getByRole('group', { name: t.messages.markSentManually });
    apiSend.mockResolvedValue({ ...HANDED, status: 'queued' });
    fireEvent.click(within(ask).getByRole('button', { name: t.messages.undoHandOff }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('POST', `/messages/${HANDED.id}/retry`),
    );
  });

  it('a queued row whose template Meta has not approved says so', async () => {
    renderThread();
    await screen.findByRole('log');
    const waiting = bubble('بقيت حلقتان');
    await waitFor(() => expect(waiting.getByText(t.messages.waitingTemplate)).toBeTruthy());
    expect(
      waiting.getByText(t.inbox.templateLine.replace('{name}', t.templates.names.renewal_due)),
    ).toBeTruthy();
    expect(waiting.queryByRole('button', { name: t.messages.retry })).toBeNull();
    expect(waiting.getByRole('link', { name: t.messages.clickToChat })).toBeTruthy();
  });
});
