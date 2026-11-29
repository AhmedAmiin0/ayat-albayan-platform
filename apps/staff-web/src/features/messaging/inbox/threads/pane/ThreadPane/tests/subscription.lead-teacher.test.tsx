import { uid } from '@/features/messaging/inbox/testing/uid';
import type { ThreadDetail } from '@ab/shared';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SETTINGS } from '@/test/settings-fixture';
import { t } from '@ab/web-kit';
import { detail, lead, PHONE, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { ThreadPane } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadPane';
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
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

function renderThread(page: ThreadDetail) {
  routeFetch(apiFetch, [
    ['/threads/%2B966501234567', page],
    ['/messaging/templates', []],
    ['/settings', SETTINGS],
    ['/leads?', { items: [lead()], total: 1, page: 1, pageSize: 5 }],
  ]);
  renderWithClient(<ThreadPane phone={PHONE} listSearch={{ page: 1 }} />);
}

/** The tone of the first chip whose word is `label` (docs/07 §6): a child's status may share it. */
const tone = (label: string) =>
  screen.getAllByText(label)[0]?.closest('[data-tone]')?.getAttribute('data-tone');

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('subscription in the chat (R-SUB-01)', () => {
  it('a lead: «غير مشترك» and «اشترك» opens the wizard with a regular package', async () => {
    renderThread({
      ...detail([]),
      people: { guardian: null, lead: { id: uid('lead-1'), status: 'new' }, students: [] },
    });
    const subscribe = await screen.findByRole('link', { name: t.inbox.subscription.subscribe });
    const search = new URLSearchParams({
      leadId: 'lead-1',
      phone: PHONE,
      name: 'أم سهيلة',
      pkg: '8',
    });
    expect(subscribe.getAttribute('href')).toBe(`/admin/book?${search}`);
    expect(tone(t.inbox.subscription.badge.none)).toBe('neutral');
    expect(screen.queryByRole('complementary', { name: t.inbox.subscription.title })).toBeNull();
  });

  it('a teacher: no subscription chip and no subscribe buttons', async () => {
    const teacher = thread({
      lead_id: null,
      lead_status: null,
      teacher_id: uid('t-1'),
      display_name: 'أبرار',
    });
    renderThread({ ...detail([]), thread: teacher });
    await screen.findByRole('heading', { name: 'أبرار' });
    for (const label of Object.values(t.inbox.subscription.badge))
      expect(screen.queryByText(label)).toBeNull();
    expect(screen.queryByRole('button', { name: new RegExp(t.subscriptions.new) })).toBeNull();
    expect(screen.queryByRole('link', { name: t.inbox.subscription.subscribe })).toBeNull();
  });
});
