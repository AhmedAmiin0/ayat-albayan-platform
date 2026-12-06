import { formatPhone } from '@ab/core';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { ChatAnchorContext } from '@/features/messaging/inbox/shared/chat-anchor';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { ThreadList } from '@/features/messaging/inbox/threads/list/ThreadList';
import { emptyTitle } from '@/features/messaging/inbox/threads/list/empty-title';
import { mockCall } from '@ab/testing/mock-call';
import type { InboxResultTab } from '@/features/messaging/inbox/shared/result-tab.schemas';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const W = t.inbox.messageSearch;
const ID = 'd0000000-0000-4000-8000-000000000001';
const HIT = {
  id: ID,
  created_at: '2026-10-01T09:30:00.123456+00:00',
  snippet: 'موعد درس الإسلام اليوم',
  phone_e164: '+966500000007',
  display_name: 'ولي أمر تجريبي',
};

interface ShowOptions {
  threads?: ReturnType<typeof thread>[];
  msg?: string;
  tab?: InboxResultTab;
  onFilter?: (patch: Record<string, unknown>) => void;
}

function show(q: string, opts: ShowOptions = {}) {
  const open = vi.fn();
  renderWithClient(
    <ChatAnchorContext value={{ msg: undefined, anchor: vi.fn(), open }}>
      <ThreadList
        search={{ page: 1, q, msg: opts.msg, tab: opts.tab }}
        threads={opts.threads ?? []}
        onFilter={opts.onFilter ?? vi.fn()}
        total={opts.threads?.length}
      />
    </ChatAnchorContext>,
  );
  return open;
}

const tab = (name: string) => screen.getByRole('tab', { name: new RegExp(name) });

afterEach(() => mockApi.reset('read'));

describe('message hits as a search tab (docs/37 NEW 1, docs/66 UX-R2-53)', () => {
  it('1–2 characters: the hint, no section and no request', () => {
    show('اَبْ');
    expect(screen.getByText(W.hint)).toBeTruthy();
    expect(screen.queryByRole('tab')).toBeNull();
    expect(mockApi.reads()).toHaveLength(0);
  });

  it('from 3 characters: the hits with the match marked, «عرض مزيد من الرسائل» while a cursor remains', async () => {
    mockApi.onRead(() => ({ items: [HIT], next_cursor: 'c_1' }));
    show('اسلام');
    expect(await screen.findByText(HIT.display_name)).toBeTruthy();
    expect(tab(W.inMessages).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel', { name: new RegExp(W.inMessages) })).toBeTruthy();
    expect(screen.queryByText(emptyTitle({ page: 1, q: 'اسلام' }))).toBeNull();
    expect(document.querySelector('mark')?.textContent).toBe('إسلام');
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: `/threads/search?q=${encodeURIComponent('اسلام')}`,
    });
    fireEvent.click(screen.getByRole('button', { name: W.more }));
    expect(mockApi.reads().at(-1)).toEqual({
      method: 'GET',
      path: `/threads/search?q=${encodeURIComponent('اسلام')}&cursor=c_1`,
    });
  });

  it('a tap opens that chat at that message; the open hit is marked current', async () => {
    mockApi.onRead(() => ({ items: [HIT], next_cursor: null }));
    const open = show('اسلام', { msg: ID });
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(HIT.display_name) }));
    expect(open).toHaveBeenCalledWith({ phone: HIT.phone_e164, msg: ID });
    expect(
      screen
        .getByRole('button', { name: new RegExp(HIT.display_name) })
        .getAttribute('aria-current'),
    ).toBe('true');
    expect(screen.queryByRole('button', { name: W.more })).toBeNull();
  });

  it('with chats: «المحادثات (n)» opens first and the hits wait in their own tab', async () => {
    mockApi.onRead(() => ({ items: [HIT], next_cursor: null }));
    const onFilter = vi.fn();
    show('اسلام', { threads: [thread()], onFilter });
    expect(tab(W.chats).getAttribute('aria-selected')).toBe('true');
    expect(tab(W.chats).textContent).toContain('1');
    expect(screen.queryByText(HIT.display_name)).toBeNull();
    fireEvent.click(tab(W.inMessages));
    expect(onFilter).toHaveBeenCalledWith({ tab: 'messages' });
  });

  it('a picked «في نص الرسائل» shows the hits beside matching chats', async () => {
    mockApi.onRead(() => ({ items: [HIT], next_cursor: null }));
    show('اسلام', { threads: [thread()], tab: 'messages' });
    expect(await screen.findByText(HIT.display_name)).toBeTruthy();
    expect(screen.queryByRole('list', { name: t.inbox.title })).toBeNull();
  });

  it('a picked chats tab with no chat says no chat matches', () => {
    mockApi.onRead(() => ({ items: [HIT], next_cursor: null }));
    show('اسلام', { tab: 'chats' });
    expect(screen.getByText(emptyTitle({ page: 1, q: 'اسلام' }))).toBeTruthy();
  });

  it('nothing found says so', async () => {
    mockApi.onRead(() => ({ items: [], next_cursor: null }));
    show('وداعا');
    expect(await screen.findByText(W.empty)).toBeTruthy();
  });

  it('a failed search says so', async () => {
    mockApi.onRead(() => Promise.reject(new Error('down')));
    show('وداعا');
    expect(await screen.findByText(W.failed)).toBeTruthy();
  });

  it('a chat without a name shows its number as an LTR island', async () => {
    mockApi.onRead(() => ({ items: [{ ...HIT, display_name: null }], next_cursor: null }));
    show('اسلام');
    const phone = await screen.findByText(formatPhone(HIT.phone_e164));
    expect(phone.closest('bdi')?.getAttribute('dir')).toBe('ltr');
  });
});
