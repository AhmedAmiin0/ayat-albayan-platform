import type { CrmInboxTeam } from '@ab/shared';
import { aTeamPerson } from '@ab/shared/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { ADMIN_KEYS } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';
import { listReads, NOW, showList } from './list-setup';
import { mockApi } from './mocks';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const ZAHRA = { id: 'b1000000-0000-4000-8000-000000000001', name: 'زهراء' };
const LAYLA = { id: 'b1000000-0000-4000-8000-000000000002', name: 'ليلى' };
const TEAM: CrmInboxTeam = {
  people: [
    aTeamPerson().as(ZAHRA).withOpen(5).build(),
    aTeamPerson().as(LAYLA).withOpen(2).offline().build(),
  ],
  unassigned: 3,
  oldest_unanswered_at: '2026-12-18T07:20:00.000Z',
  server_now: NOW,
};
const S = t.crm.inbox.screen;
const strip = () => screen.getByRole('region', { name: t.crm.inbox.team.title });

afterEach(() => mockApi.reset());

describe('«الفريق الآن» (admin only)', () => {
  it('each person with open chats and presence, the queue, and the oldest wait by server time', async () => {
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS, team: TEAM });
    const s = await screen.findByRole('region', { name: t.crm.inbox.team.title });
    expect(await within(s).findByRole('button', { name: `${S.online}زهراء5` })).toBeTruthy();
    expect(within(s).getByRole('button', { name: `${S.away}ليلى2` })).toBeTruthy();
    expect(within(s).getByRole('button', { name: `${t.crm.inbox.tabs.unassigned}3` })).toBeTruthy();
    expect(within(s).getByText('أقدم رسالة بلا رد: 40 د')).toBeTruthy();
  });

  it('a person filters the list by them; «كل الفريق» clears it', async () => {
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS, team: TEAM });
    fireEvent.click(await within(strip()).findByRole('button', { name: /زهراء/ }));
    await waitFor(() => expect(listReads(mockApi).at(-1)).toContain(`assignee=${ZAHRA.id}`));
    expect(
      within(strip()).getByRole('button', { name: /زهراء/ }).getAttribute('aria-pressed'),
    ).toBe('true');
    fireEvent.click(within(strip()).getByRole('button', { name: S.teamAll }));
    const all = within(strip()).getByRole('button', { name: S.teamAll });
    await waitFor(() => expect(all.getAttribute('aria-pressed')).toBe('true'));
    expect(listReads(mockApi)[0]).not.toContain('assignee=');
  });

  it('the queue chip opens «غير مسندة»', async () => {
    showList({ api: mockApi, role: 'admin', keys: ADMIN_KEYS, team: TEAM });
    fireEvent.click(await within(strip()).findByRole('button', { name: /3$/ }));
    await waitFor(() => expect(listReads(mockApi).at(-1)).toContain('tab=unassigned'));
  });

  it('sales and teachers have no strip and never ask for the team', async () => {
    showList({ api: mockApi, role: 'sales', keys: ['inbox.read', 'inbox.read_all'] });
    await waitFor(() => expect(listReads(mockApi)).toHaveLength(1));
    expect(screen.queryByRole('region', { name: t.crm.inbox.team.title })).toBeNull();
    expect(mockApi.reads().some((r) => r.path.startsWith('/crm/inbox/team'))).toBe(false);
  });
});
