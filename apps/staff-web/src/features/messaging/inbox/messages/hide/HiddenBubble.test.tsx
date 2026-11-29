import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { message } from '@/features/messaging/inbox/testing/inbox-fixture';
import { ADMIN, SALES, showLog } from './hide.testing';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const h = t.inbox.hide;
const hidden = message({
  id: 'm1',
  body: null,
  hidden: { by_name: 'سارة', at: '2026-10-30T11:00:00Z' },
});

describe('a message hidden from the platform', () => {
  afterEach(() => mockApi.reset('write'));

  it('is a muted placeholder saying it is still on the customer’s phone, with who; no menu', () => {
    showLog(hidden, SALES);
    expect(screen.getByText(h.placeholder)).toBeTruthy();
    expect(screen.getByText(/سارة/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.inbox.reply.menu })).toBeNull();
    expect(screen.queryByRole('button', { name: h.unhide })).toBeNull();
  });

  it('a login that is gone: «أُخفيت · time» without a name', () => {
    showLog({ ...hidden, hidden: { by_name: null, at: '2026-10-30T11:00:00Z' } }, SALES);
    const prefix = h.byUnknown.replace('{time}', '');
    expect(screen.getByText((text) => text.startsWith(prefix))).toBeTruthy();
    expect(screen.queryByText(/سارة/)).toBeNull();
  });

  it('only the admin gets «إظهار», which DELETEs the hide', async () => {
    mockApi.onWrite(() => undefined);
    showLog(hidden, ADMIN);
    fireEvent.click(screen.getByRole('button', { name: h.unhide }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'DELETE',
        path: '/threads/%2B966501234567/messages/m1/hide',
        body: undefined,
      }),
    );
  });
});
