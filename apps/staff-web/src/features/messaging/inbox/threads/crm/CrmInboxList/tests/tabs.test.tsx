import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { ADMIN_KEYS } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';
import { listReads, showList, TODAY } from './list-setup';
import { mockApi } from './mocks';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const T = t.crm.inbox.tabs;
const tabNames = () =>
  within(screen.getByRole('tablist', { name: t.crm.inbox.actions.assignTitle }))
    .getAllByRole('tab')
    .map((tab) => tab.textContent);

afterEach(() => mockApi.reset());

describe('the gated inbox tabs per role and key (docs/77-crm-inbox-plan Task 6)', () => {
  it('admin: «الكل», «غير مسندة», «محادثاتي»; «الكل» first and asked', async () => {
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS });
    expect(tabNames()).toEqual([T.all, T.unassigned, T.mine]);
    await waitFor(() => expect(listReads(mockApi)[0]).toContain('tab=all'));
  });

  it('a tab asks its own filter', async () => {
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS });
    fireEvent.click(screen.getByRole('tab', { name: T.mine }));
    await waitFor(() => expect(listReads(mockApi).at(-1)).toContain('tab=mine'));
  });

  it('sales with inbox.claim and inbox.read_all: «محادثاتي», «غير مسندة», «الكل»', async () => {
    showList({
      api: mockApi,
      role: 'sales',
      keys: ['inbox.read', 'inbox.claim', 'inbox.read_all'],
    });
    expect(tabNames()).toEqual([T.mine, T.unassigned, T.all]);
    await waitFor(() => expect(listReads(mockApi)[0]).toContain('tab=mine'));
  });

  it("sales without inbox.read_all keep today's list as the default view, asking nothing", () => {
    showList({ api: mockApi, role: 'sales', keys: ['inbox.read'] });
    expect(tabNames()).toEqual([T.all, T.mine]);
    expect(screen.getByText(TODAY)).toBeTruthy();
    expect(listReads(mockApi)).toEqual([]);
    expect(screen.queryByRole('tab', { name: T.unassigned })).toBeNull();
  });

  it('teacher: only «محادثات طلابي»', async () => {
    showList({ api: mockApi, role: 'teacher', keys: ['inbox.read'] });
    expect(tabNames()).toEqual([T.students]);
    await waitFor(() => expect(listReads(mockApi)[0]).toContain('tab=students'));
  });

  it('the channel filter: WhatsApp on, Instagram and Facebook locked as «غير متصل»', () => {
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS });
    const C = t.crm.inbox.channel;
    const group = screen.getByRole('group', { name: t.crm.inbox.screen.channels });
    expect(within(group).getByRole('radio', { name: new RegExp(C.all) })).toBeTruthy();
    expect(within(group).getByRole<HTMLInputElement>('radio', { name: C.whatsapp }).disabled).toBe(
      false,
    );
    const ig = within(group).getByRole<HTMLInputElement>('radio', {
      name: new RegExp(C.instagram),
    });
    expect(ig.disabled).toBe(true);
    expect(within(group).getAllByText(C.offline)).toHaveLength(2);
  });

  it('picking WhatsApp asks the list for that channel', async () => {
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS });
    fireEvent.click(screen.getByRole('radio', { name: t.crm.inbox.channel.whatsapp }));
    await waitFor(() => expect(listReads(mockApi).at(-1)).toContain('channel=whatsapp'));
  });
});
