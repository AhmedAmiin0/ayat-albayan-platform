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
const views = () => screen.getByRole('group', { name: W.preview.label });

afterEach(() => mockApi.reset());

describe('«معاينة كـ» (inbox.preview_as)', () => {
  it("as the teacher: the teacher's tab read with as=teacher, a banner, no strip, no toggle", async () => {
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS });
    fireEvent.click(within(views()).getByRole('button', { name: W.screen.roles.teacher }));
    expect(await screen.findByText(/معاينة كما يراها المعلم/)).toBeTruthy();
    await waitFor(() => expect(listReads(mockApi).at(-1)).toContain('as=teacher'));
    expect(listReads(mockApi).at(-1)).toContain('tab=students');
    expect(screen.getByRole('tab', { name: W.tabs.students })).toBeTruthy();
    expect(screen.queryByRole('region', { name: W.team.title })).toBeNull();
    expect(screen.queryByText(W.actions.available)).toBeNull();
    expect(mockApi.writes()).toEqual([]);
  });

  it('preview as teacher: the hidden-number words, no owner', async () => {
    const thread = `t_${'a'.repeat(43)}`;
    const rows = [aConversationRow().withThread(thread).named(null).heldByOther().build()];
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS, rows });
    fireEvent.click(within(views()).getByRole('button', { name: W.screen.roles.teacher }));
    const list = await screen.findByRole('list', { name: W.screen.listLabel });
    expect(await within(list).findByText(W.screen.hiddenNumber)).toBeTruthy();
    expect(list.textContent).not.toContain(thread);
    expect(within(list).queryByText(W.tabs.unassigned)).toBeNull();
  });

  it("as sales: the sales tabs by the role's own keys, then back to the admin's own view", async () => {
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS });
    fireEvent.click(within(views()).getByRole('button', { name: W.screen.roles.sales }));
    await waitFor(() => expect(listReads(mockApi).at(-1)).toContain('as=sales'));
    expect(screen.getByRole('tab', { name: W.tabs.mine })).toBeTruthy();
    fireEvent.click(within(views()).getByRole('button', { name: W.screen.roles.admin }));
    expect(screen.queryByText(/معاينة كما يراها/)).toBeNull();
    expect(screen.getByRole('region', { name: W.team.title })).toBeTruthy();
  });

  it('without inbox.preview_as there is no «معاينة كـ»', () => {
    showList({ api: mockApi, role: 'sales', keys: ['inbox.read', 'inbox.read_all'] });
    expect(screen.queryByRole('group', { name: W.preview.label })).toBeNull();
  });

  it('a row tapped while previewing opens nothing: it is no link at all', async () => {
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS, rows: [aConversationRow().build()] });
    fireEvent.click(within(views()).getByRole('button', { name: W.screen.roles.sales }));
    const list = await screen.findByRole('list', { name: W.screen.listLabel });
    await waitFor(() => expect(within(list).queryByRole('link')).toBeNull());
    const row = within(list).getByText(aConversationRow().build().display_name ?? '');
    fireEvent.click(row);
    expect(row.closest('a')).toBeNull();
    expect(mockApi.writes()).toEqual([]);
  });
});
