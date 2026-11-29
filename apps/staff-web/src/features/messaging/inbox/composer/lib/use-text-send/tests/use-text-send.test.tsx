import type { MessageView, ThreadDetail } from '@ab/shared';
import { act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { threadQuery } from '@/features/messaging/inbox/api/thread-query';
import { detail, PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { clearAllDrafts } from '@/features/messaging/inbox/composer/lib/draft-store';
import { uid } from '@/features/messaging/inbox/testing/sent-fixture';
import { mockCall } from '@ab/testing/mock-call';
import { ID, PATH, readPaths, row, sending, server, SERVER, setup } from './send-setup';

// docs/44 BUG3 (web): the text shows at once as a queued bubble, the API's row takes its place,
// and only the open chat's newest page is read again (docs/43 AU4), never every ['threads'] query.

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const paths = () => readPaths(mockApi);

afterEach(() => {
  mockApi.reset('write');
  mockApi.reset('read');
  clearAllDrafts();
});

describe('useTextSend: an optimistic send', () => {
  it('shows the provisional row at once, then the API row; five pages loaded, one GET', async () => {
    let answer: (v: MessageView) => void = () => undefined;
    mockApi.onWrite(() => new Promise<MessageView>((resolve) => (answer = resolve)));
    mockApi.onRead(() => detail([row('m40', 40), { ...server, status: 'sent' }]));
    const s = setup();
    act(() => s.hook.result.current.mutate(sending()));
    await waitFor(() => expect(s.ids().at(-1)).toBe(ID));
    expect(s.cached()?.pages[0]?.messages.at(-1)).toMatchObject({ status: 'queued', body: 'وصلت' });
    expect(s.listRow()).toMatchObject({ last_body: 'وصلت', last_status: 'queued' });
    act(() => answer(server));
    await waitFor(() => expect(s.cached()?.pages[0]?.messages.at(-1)?.status).toBe('sent'));
    expect(paths()).toEqual([PATH]);
    expect(s.cached()?.pages).toHaveLength(5);
    expect(s.ids()).toEqual([...['m01', 'm10', 'm20', 'm30', 'm40'].map(uid), SERVER]);
  });

  it('no double row when a read brought the server row in before the answer', async () => {
    let answer: (v: MessageView) => void = () => undefined;
    mockApi.onWrite(() => new Promise<MessageView>((resolve) => (answer = resolve)));
    mockApi.onRead(() => detail([row('m40', 40), server]));
    const s = setup();
    act(() => s.hook.result.current.mutate(sending()));
    await waitFor(() => expect(s.ids().at(-1)).toBe(ID));
    const key = threadQuery(PHONE).queryKey;
    // A delta or realtime read lands the server row while the provisional one is still there.
    const withServer = (p: ThreadDetail, i: number) =>
      i === 0 ? { ...p, messages: [...p.messages, server] } : p;
    act(() => {
      s.client.setQueryData(key, (old) => old && { ...old, pages: old.pages.map(withServer) });
    });
    act(() => answer(server));
    await waitFor(() => expect(s.hooks.settled).toHaveBeenCalled());
    await waitFor(() => expect(paths()).toEqual([PATH]));
    expect(s.ids().filter((id) => id === SERVER || id === ID)).toEqual([SERVER]);
  });
});
