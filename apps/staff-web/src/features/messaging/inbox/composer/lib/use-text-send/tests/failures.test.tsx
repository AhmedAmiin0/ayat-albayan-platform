import type { MessageView } from '@ab/shared';
import { act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SEND_UNCONFIRMED } from '@ab/client-core';
import { ApiError } from '@ab/web-kit';
import { threadQuery } from '@/features/messaging/inbox/api/thread-query';
import { threadKeys } from '@/features/messaging/inbox/api/keys';
import { PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { clearAllDrafts, getDraft } from '@/features/messaging/inbox/composer/lib/draft-store';
import { mockCall } from '@ab/testing/mock-call';
import { ID, readPaths, sending, server, setup } from './send-setup';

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
  it('a refused send (4xx) takes the row out and puts the text back with its key', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(422, null)));
    const s = setup();
    act(() => s.hook.result.current.mutate(sending()));
    await waitFor(() => expect(s.hooks.settled).toHaveBeenCalled());
    expect(s.ids()).not.toContain(ID);
    expect(getDraft(PHONE)).toMatchObject({ text: 'وصلت', failed: { text: 'وصلت', id: ID } });
    expect(paths()).toEqual([]);
  });

  it('no answer (a 5xx too): the bubble stays «unconfirmed», the text and its id pin the box', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(502, null)));
    const s = setup();
    act(() => s.hook.result.current.mutate(sending()));
    await waitFor(() => expect(s.hooks.settled).toHaveBeenCalled());
    const bubble = s.cached()?.pages[0]?.messages.find((m) => m.id === ID);
    expect(bubble?.error_code).toBe(SEND_UNCONFIRMED);
    expect(getDraft(PHONE)).toMatchObject({
      text: 'وصلت',
      failed: { id: ID, code: SEND_UNCONFIRMED },
    });
    expect(paths()).toEqual([]);
    // The retry (edited) with the pinned id takes the old bubble's place: one bubble, not two.
    mockApi.onWrite(() => new Promise(() => undefined));
    act(() => s.hook.result.current.mutate({ ...sending(), text: 'وصلت الآن' }));
    await waitFor(() => expect(s.ids().filter((id) => id === ID)).toHaveLength(1));
    expect(s.cached()?.pages[0]?.messages.find((m) => m.id === ID)?.body).toBe('وصلت الآن');
  });

  it('a read in flight at the answer is replaced by a full one; the badge refreshes too', async () => {
    let answer: (v: MessageView) => void = () => undefined;
    mockApi.onWrite(() => new Promise<MessageView>((resolve) => (answer = resolve)));
    const s = setup();
    act(() => s.hook.result.current.mutate(sending()));
    await waitFor(() => expect(s.ids().at(-1)).toBe(ID));
    // A focus refetch starts while the POST is in flight: it holds the queued row.
    mockApi.onRead(() => new Promise(() => undefined));
    void act(() => s.client.refetchQueries({ queryKey: threadQuery(PHONE).queryKey }));
    const spy = vi.spyOn(s.client, 'invalidateQueries');
    act(() => answer(server));
    const detailKey = threadQuery(PHONE).queryKey;
    await waitFor(() => expect(spy).toHaveBeenCalledWith({ queryKey: detailKey }));
    expect(spy).toHaveBeenCalledWith({ queryKey: threadKeys.navCount });
    expect(spy).not.toHaveBeenCalledWith({ queryKey: threadKeys.all });
  });
});
