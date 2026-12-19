import type { StaffTree } from '@ab/client-core';
import type { ThreadLesson } from '@ab/shared';
import { aNote } from '@ab/shared/testing';
import { screen, within } from '@testing-library/react';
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
const S = t.crm.inbox.screen;
const OWNER = { id: 'b1000000-0000-4000-8000-000000000003', name: 'هند' };
const LESSON: ThreadLesson = {
  id: 'f1000000-0000-4000-8000-000000000001',
  starts_at: '2026-12-19T14:00:00.000Z',
  meeting_link: null,
  student_names: ['يوسف'],
  tz: 'Asia/Riyadh',
};

function show(role: StaffTree, thread: string) {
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
  const keys = role === 'teacher' ? ['inbox.read' as const, 'inbox.notes' as const] : ADMIN_KEYS;
  renderCrm(
    <CrmLogNotes phone={thread}>
      <CrmContactPanel phone={thread} lessons={[LESSON]} />
    </CrmLogNotes>,
    { role, keys, scope: { opened } },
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

  it('a chat not opened from the gated list has no panel', () => {
    renderCrm(<CrmContactPanel phone="+966598917071" lessons={[]} />, {
      role: 'admin',
      keys: ADMIN_KEYS,
    });
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(mockApi.requests()).toEqual([]);
  });
});
