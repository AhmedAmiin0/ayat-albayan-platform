import type { CallView } from '@ab/shared';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { CallsLog } from '@/features/messaging/calls/log/CallsLog/CallsLog';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { InboxModeContext } from '@/features/messaging/inbox';

const ID1 = 'c0000000-0000-4000-8000-000000000001';
const ID2 = 'c0000000-0000-4000-8000-000000000002';
const STAFF = 'a0000000-0000-4000-8000-000000000001';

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

const call = (patch: Partial<CallView>): CallView => ({
  id: ID1,
  phone_e164: '+966501234567',
  direction: 'outbound',
  status: 'ended',
  end_reason: 'completed',
  display_name: 'أم سهيلة',
  staff_id: STAFF,
  started_at: '2026-10-26T10:00:00Z',
  answered_at: null,
  ended_at: null,
  duration_seconds: 134,
  ...patch,
});

afterEach(() => apiFetch.mockReset());

describe('«المكالمات»', () => {
  it('lists the calls newest first with name, kind and talk time; a row opens the chat', async () => {
    routeFetch(apiFetch, [
      [
        '/calls?limit=100',
        [
          call({}),
          call({
            id: ID2,
            direction: 'inbound',
            end_reason: 'missed',
            duration_seconds: null,
            display_name: null,
          }),
        ],
      ],
    ]);
    renderWithClient(<CallsLog />);
    const list = await screen.findByRole('list', { name: t.calls.log.title });
    const rows = list.querySelectorAll('li');
    expect(rows).toHaveLength(2);
    expect(rows[0]?.textContent).toContain('أم سهيلة');
    expect(rows[0]?.textContent).toContain('2:14');
    expect(rows[1]?.textContent).toContain(t.calls.entry.missed);
    expect(rows[0]?.querySelector('a')?.getAttribute('href')).toContain('phone=%2B966501234567');
  });

  it('says so when there are none', async () => {
    routeFetch(apiFetch, [['/calls?limit=100', []]]);
    renderWithClient(<CallsLog />);
    expect(await screen.findByText(t.calls.log.empty)).toBeTruthy();
  });

  it('a teacher row links nowhere: a call carries a phone, never a chat ref', async () => {
    routeFetch(apiFetch, [['/calls?limit=100', [call({ display_name: null })]]]);
    renderWithClient(
      <InboxModeContext.Provider value="teacher">
        <CallsLog />
      </InboxModeContext.Provider>,
    );
    const list = await screen.findByRole('list', { name: t.calls.log.title });
    expect(list.querySelector('a')).toBeNull();
    expect(list.textContent).toContain(t.inbox.unknownNumber);
    expect(list.textContent).not.toContain('966');
  });
});
