import { t } from '@ab/web-kit';
import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ADMIN_KEYS } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';
import { aState, ME, SALMA, showBar, writesTo } from './bar-setup';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const A = t.crm.inbox.actions;

afterEach(() => mockApi.reset());

describe('who is viewing, read marks and the preview', () => {
  it('opening the chat says «viewing» and marks it read; others viewing are named', async () => {
    const viewers = [SALMA, { id: ME, name: 'أنا' }];
    showBar({ api: mockApi, state: aState({ viewers }), keys: ADMIN_KEYS });
    expect(await screen.findByText(`${SALMA.name} يشاهد هذه المحادثة الآن`)).toBeTruthy();
    expect(screen.queryByText('أنا يشاهد هذه المحادثة الآن')).toBeNull();
    await waitFor(() => expect(writesTo(mockApi, 'viewing')).toHaveLength(1));
    await waitFor(() => expect(writesTo(mockApi, 'read')).toHaveLength(1));
  });

  it('in preview it is read with `as` and writes nothing: no marks, no buttons', async () => {
    showBar({
      api: mockApi,
      state: aState({ status: 'open' }),
      keys: ADMIN_KEYS,
      preview: 'sales',
    });
    expect(await screen.findByText(t.crm.inbox.status.open)).toBeTruthy();
    expect(mockApi.reads().some((r) => r.path.endsWith('?as=sales'))).toBe(true);
    for (const name of [A.claim, A.close, A.reopen]) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(mockApi.writes()).toEqual([]);
  });

  it('a chat not opened from the gated list shows and asks nothing', () => {
    showBar({ api: mockApi, state: aState(), keys: ADMIN_KEYS, opened: false });
    expect(screen.queryByRole('group', { name: A.assignTitle })).toBeNull();
    expect(mockApi.requests()).toEqual([]);
  });
});
