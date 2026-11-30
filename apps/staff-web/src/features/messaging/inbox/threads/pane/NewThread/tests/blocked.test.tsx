import { uid } from '@/features/messaging/inbox/testing/uid';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { NewThread } from '@/features/messaging/inbox/threads/pane/NewThread/NewThread';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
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
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { auth: { getSession: async () => ({ data: { session: { access_token: 'x' } } }) } },
}));

const ME = [
  '/auth/me',
  { id: uid('u1'), email: null, role: 'sales', permissions: ['messages.read'] },
] as const;

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

// A number with no message yet: the conversation must still be startable from it.
describe('starting a conversation (no thread yet)', () => {
  it('W7 sales with no template allowed: why she cannot start it, and no form', async () => {
    routeFetch(apiFetch, [ME, ['/messaging/templates', []]]);
    renderWithClient(
      <InboxModeContext.Provider value="sales">
        <NewThread phone={PHONE} lessons={[]} />
      </InboxModeContext.Provider>,
    );
    expect(await screen.findByText(t.inbox.newChat.noAllowed)).toBeTruthy();
    expect(screen.queryByText(t.inbox.newChat.firstTemplate)).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('button', { name: t.inbox.composer.sendTemplate })).toBeNull();
  });

  it('round 2 J: sales without messages.read reads the permission line, not «no template»', async () => {
    routeFetch(apiFetch, [
      ['/auth/me', { id: uid('u1'), email: null, role: 'sales', permissions: [] }],
    ]);
    renderWithClient(
      <InboxModeContext.Provider value="sales">
        <NewThread phone={PHONE} lessons={[]} />
      </InboxModeContext.Provider>,
    );
    expect(await screen.findByText(t.inbox.composer.noPermissionHelp)).toBeTruthy();
    expect(screen.queryByText(t.inbox.newChat.noAllowed)).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
  });
});
