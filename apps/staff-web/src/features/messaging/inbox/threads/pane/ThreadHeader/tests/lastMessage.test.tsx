import { currentServerNow } from '@ab/client-core';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { t } from '@ab/web-kit';
import { ThreadHeader } from '@/features/messaging/inbox/threads/pane/ThreadHeader/ThreadHeader';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const show = (lastInboundAt: string | null) => {
  routeFetch(apiFetch, []);
  renderWithClient(
    <InboxModeContext.Provider value="admin">
      <ThreadHeader
        thread={thread({ last_inbound_at: lastInboundAt })}
        listSearch={{ page: 1 }}
        headingId="h"
        badge={null}
      />
    </InboxModeContext.Provider>,
  );
};
const p = t.presence;

describe('ThreadHeader: «آخر رسالة …» for a WhatsApp contact (docs/33 §4)', () => {
  afterEach(() => apiFetch.mockReset());

  it('the time since their last inbound message', () => {
    show(new Date(currentServerNow().getTime() - 3 * 60_000).toISOString());
    const when = p.minutes.few.replace('{n}', '3');
    expect(screen.getByText(p.lastMessage.replace('{when}', when))).toBeTruthy();
  });

  it('they never wrote: no line', () => {
    show(null);
    expect(screen.queryByText(p.lastMessage.replace('{when}', ''), { exact: false })).toBeNull();
  });
});
