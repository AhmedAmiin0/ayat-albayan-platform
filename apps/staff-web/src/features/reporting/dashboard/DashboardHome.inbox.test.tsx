import type { ThreadView } from '@ab/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { QuickActions } from './work/QuickActions';
import { RecentInbox } from './work/RecentInbox';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({ Link: (await import('./link-mock')).Link }));

const wrap = (ui: ReactNode) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {ui}
    </QueryClientProvider>,
  );

/** The chat row's other fields, as the shared list route reads a whole row. */
const QUIET = {
  last_template_key: null,
  last_status: 'delivered',
  last_media_mime: null,
  last_inbound_at: null,
  lead_id: null,
  lead_name: null,
  lead_status: null,
  lead_source: null,
  guardian_id: null,
  guardian_name: null,
  guardian_tz: null,
  teacher_id: null,
  teacher_name: null,
  session_open: false,
  subscribed: false,
} as const;

const thread = (n: number): ThreadView => ({
  ...QUIET,
  last_message_id: `d0000000-0000-4000-8000-00000000000${n}`,
  phone_e164: `+96650000000${n}`,
  display_name: `ولي أمر ${n}`,
  unread_count: n === 1 ? 2 : 0,
  last_message_at: '2026-10-05T09:00:00.000Z',
  last_direction: 'inbound',
  last_body: `رسالة ${n}`,
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-10-05T10:00:00.000Z'));
});
afterEach(() => {
  vi.useRealTimers();
  mockApi.reset('read');
});

describe('RecentInbox', () => {
  it('the newest five threads, each opening in the inbox, unread in bold', async () => {
    mockApi.onRead(() => ({
      items: [1, 2, 3, 4, 5, 6, 7].map(thread),
      total: 7,
      page: 1,
      pageSize: 30,
    }));
    wrap(<RecentInbox />);
    const first = await screen.findByRole('link', {
      name: t.inbox.openThread.replace('{name}', 'ولي أمر 1'),
    });
    expect(first.getAttribute('href')).toBe('/admin/inbox?page=1&phone=%2B966500000001');
    expect(screen.getAllByRole('link', { name: /ولي أمر/ })).toHaveLength(5);
    expect(screen.getByText('ولي أمر 1').className).toContain('font-bold');
  });

  it("the link names our last status, since its label replaces the ticks' own name", async () => {
    const ours: ThreadView = { ...thread(1), last_direction: 'outbound', last_status: 'read' };
    mockApi.onRead(() => ({ items: [ours], total: 1, page: 1, pageSize: 30 }));
    wrap(<RecentInbox />);
    const name = `${t.inbox.openThread.replace('{name}', 'ولي أمر 1')} — ${t.enums.messageStatus.read}`;
    expect(await screen.findByRole('link', { name })).toBeTruthy();
  });

  it('an empty inbox says so', async () => {
    mockApi.onRead(() => ({ items: [], total: 0, page: 1, pageSize: 30 }));
    wrap(<RecentInbox />);
    expect(await screen.findByText(t.dashboard.home.inboxEmpty)).toBeTruthy();
  });
});

describe('QuickActions', () => {
  it('new meeting, add a student (the dialog opens here) and book a lesson', () => {
    mockApi.onRead(() => []);
    wrap(<QuickActions />);
    const group = screen.getByRole('group', { name: t.dashboard.home.quick });
    expect(within(group).getByText(t.meetings.new)).toBeTruthy();
    expect(
      within(group).getByRole('link', { name: t.dashboard.home.book }).getAttribute('href'),
    ).toBe('/admin/book');
    fireEvent.click(within(group).getByRole('button', { name: t.dashboard.home.addStudent }));
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
