import type { Permission } from '@ab/catalog';
import { crmInboxKeys, type StaffTree } from '@ab/client-core';
import type { ThreadLesson } from '@ab/shared';
import { aNote } from '@ab/shared/testing';
import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { CrmContactPanel } from '@/features/messaging/inbox/threads/crm/CrmContactPanel';
import { CrmLogNotes } from '@/features/messaging/inbox/threads/crm/CrmLogNotes';
import { ADMIN_KEYS, renderCrm } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const ID = 'c1000000-0000-4000-8000-000000000001';
const CONTACT = 'c1000000-0000-4000-8000-000000000002';
const NOW = '2026-12-18T08:00:00.000Z';
const S = t.crm.inbox.screen;
const OWNER = { id: 'b1000000-0000-4000-8000-000000000003', name: 'هند' };
const LESSON: ThreadLesson = {
  id: 'f1000000-0000-4000-8000-000000000001',
  starts_at: '2026-12-19T14:00:00.000Z',
  meeting_link: null,
  student_names: ['يوسف'],
  tz: 'Asia/Riyadh',
};

function show(role: StaffTree, thread: string, contacts?: { on: boolean; keys: Permission[] }) {
  mockApi.answer('GET', `/crm/inbox/conversations/${ID}`, {
    conversation_id: ID,
    status: 'open',
    assignee: null,
    snoozed_until: null,
    viewers: [],
    lead_owner: role === 'teacher' ? null : OWNER,
  });
  mockApi.answer('GET', `/crm/inbox/conversations/${ID}/notes`, {
    items: [aNote().saying('تفضّل معلمة').build()],
  });
  const opened = { thread, id: ID, serverNow: '2026-12-18T08:00:00.000Z' };
  const base = role === 'teacher' ? ['inbox.read' as const, 'inbox.notes' as const] : ADMIN_KEYS;
  const keys = [...base, ...(contacts?.keys ?? [])];
  renderCrm(
    <CrmLogNotes phone={thread}>
      <CrmContactPanel phone={thread} lessons={[LESSON]} />
    </CrmLogNotes>,
    { role, keys, scope: { opened }, contactsOn: contacts?.on ?? false },
  );
}

const panel = () => screen.findByRole('complementary', { name: S.contactTitle });

afterEach(() => mockApi.reset());

describe('the contact panel', () => {
  it('admin: the WhatsApp identity with its number, the lead owner apart, notes and lessons', async () => {
    show('admin', '+966598917071');
    const p = await panel();
    expect(within(p).getByText(t.crm.inbox.channel.whatsapp)).toBeTruthy();
    expect(within(p).getByText('+966 59 891 7071').getAttribute('dir')).toBe('ltr');
    expect(await within(p).findByText(S.leadOwner.replace('{name}', OWNER.name))).toBeTruthy();
    expect(await within(p).findByText('تفضّل معلمة')).toBeTruthy();
    expect(within(p).getByText(/يوسف/)).toBeTruthy();
  });

  it('a teacher sees no number, no handle, no owner, no deal and no money', async () => {
    show('teacher', 't_abcdef');
    const p = await panel();
    expect(within(p).getByText(S.hiddenNumber).getAttribute('dir')).toBeNull();
    expect(await within(p).findByText('تفضّل معلمة')).toBeTruthy();
    expect(p.textContent).not.toMatch(/\+?\d{6,}|t_abcdef|@/);
    expect(within(p).queryByText(/مسؤول العميل/)).toBeNull();
    expect(p.textContent).not.toMatch(/ر\.س|SAR|صفقة|باقة/);
  });

  it.each([
    ['a chat opened from a link has its panel', ID, 1],
    ['a chat with no conversation yet has none', null, 0],
  ])('%s', async (_name, conversation_id, panels) => {
    mockApi.answer('GET', '/threads/%2B966598917071/conversation', {
      conversation_id,
      server_now: NOW,
    });
    const client = renderCrm(<CrmContactPanel phone="+966598917071" lessons={[]} />, {
      role: 'admin',
      keys: ADMIN_KEYS,
    });
    const lookup = crmInboxKeys.conversation('+966598917071');
    await waitFor(() => expect(client.getQueryData(lookup)).toBeTruthy());
    await waitFor(() => expect(screen.queryAllByRole('complementary')).toHaveLength(panels));
  });

  it('contacts switch off: exactly today’s panel, not one contacts request', async () => {
    show('admin', '+966598917071', { on: false, keys: ['contacts.read', 'contacts.edit'] });
    const p = await panel();
    expect(await within(p).findByText('تفضّل معلمة')).toBeTruthy();
    expect(within(p).queryByRole('region', { name: t.crm.contacts.web.contact.tags })).toBeNull();
    expect(mockApi.requests().filter((r) => r.path.startsWith('/crm/contacts'))).toEqual([]);
  });

  it('contacts switch on with contacts.read: the contact’s tags and fields join the panel', async () => {
    const row = { id: CONTACT, name: 'أم يوسف', type: 'lead', phones: ['+966598917071'] };
    mockApi.answer('GET', '/crm/contacts', { items: [row], next_cursor: null, server_now: NOW });
    mockApi.answer('GET', `/crm/contacts/${CONTACT}`, { ...row, tag_ids: [], values: [] });
    mockApi.answer('GET', '/crm/tags', { items: [] });
    mockApi.answer('GET', '/crm/fields', { items: [] });
    show('admin', '+966598917071', { on: true, keys: ['contacts.read'] });
    const p = await panel();
    expect(
      await within(p).findByRole('region', { name: t.crm.contacts.web.contact.tags }),
    ).toBeTruthy();
    expect(within(p).getByRole('region', { name: t.crm.contacts.web.contact.fields })).toBeTruthy();
  });
});
