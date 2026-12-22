import { aConversationRow } from '@ab/shared/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { ADMIN_KEYS } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';
import { listReads, showList } from './list-setup';
import { mockApi } from './mocks';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const W = t.crm.inbox;
const HIND = { id: 'b1000000-0000-4000-8000-000000000003', name: 'هند' };
const list = () => screen.findByRole('list', { name: W.screen.listLabel });

afterEach(() => mockApi.reset());

describe('the gated rows', () => {
  it('a row shows its last message, channel, status, owner and my unread count, and links to its chat', async () => {
    const row = aConversationRow()
      .assignedTo(HIND)
      .withStatus('pending')
      .unread(2)
      .previewing('متى الحلقة؟')
      .build();
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS, rows: [row] });
    const link = within(await list()).getByRole('link');
    expect(within(link).getByText(W.channel.whatsapp)).toBeTruthy();
    expect(within(link).getByText('متى الحلقة؟').getAttribute('dir')).toBe('auto');
    expect(within(link).getByText(W.status.pending)).toBeTruthy();
    expect(within(link).getByText(HIND.name)).toBeTruthy();
    expect(within(link).getByText('2')).toBeTruthy();
    expect(link.getAttribute('aria-label')).toContain(W.screen.unread.two);
    expect(link.getAttribute('href')).toContain(encodeURIComponent(row.thread));
  });

  it('the unread count in its count form: 3 takes the plural, 11 the singular', async () => {
    const rows = [
      aConversationRow().withThread('+966500000003').unread(3).build(),
      aConversationRow().withThread('+966500000011').unread(11).build(),
    ];
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS, rows });
    const [few, other] = within(await list()).getAllByRole('link');
    expect(few?.getAttribute('aria-label')).toContain(W.screen.unread.few.replace('{n}', '3'));
    expect(other?.getAttribute('aria-label')).toContain(W.screen.unread.other.replace('{n}', '11'));
  });

  it('an unassigned chat says so; an empty tab says «لا توجد محادثات هنا الآن.»', async () => {
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS, rows: [aConversationRow().build()] });
    expect(within(await list()).getByText(W.tabs.unassigned)).toBeTruthy();
    mockApi.reset();
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS, rows: [] });
    expect(await screen.findByText(W.empty)).toBeTruthy();
  });

  it('a file with no caption says what it was, never an empty line', async () => {
    const file = aConversationRow().previewing(null).lastMessage({ last_media_mime: 'image/png' });
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS, rows: [file.build()] });
    const link = within(await list()).getByRole('link');
    expect(within(link).getByTestId('crm-row-preview').textContent).toBe(t.inbox.media.image);
  });

  it('a teacher never sees a number: an unnamed chat by its ref says the number is hidden', async () => {
    const row = aConversationRow().withThread('t_abcdef').named(null).build();
    showList({ api: mockApi, role: 'teacher', keys: ['inbox.read'], rows: [row] });
    const link = within(await list()).getByRole('link');
    expect(link.textContent).toContain(W.screen.hiddenNumber);
    expect(document.body.textContent).not.toMatch(/\+?9665/);
    expect(link.getAttribute('href')).toContain('/teacher/chats/t_abcdef');
  });

  it('«عرض المزيد» reads the next page by its cursor', async () => {
    const rows = [aConversationRow().build()];
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS, rows, next: 'next-1' });
    fireEvent.click(await screen.findByRole('button', { name: W.screen.loadMore }));
    await waitFor(() => expect(listReads(mockApi).at(-1)).toContain('cursor=next-1'));
  });
});
