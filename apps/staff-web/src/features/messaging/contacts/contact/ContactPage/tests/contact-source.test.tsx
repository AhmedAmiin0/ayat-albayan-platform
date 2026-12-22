import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { ContactPage } from '@/features/messaging/contacts/contact/ContactPage';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import {
  aDetail,
  aField,
  aRow,
  aTag,
  NOW,
} from '@/features/messaging/contacts/testing/contacts-fixture';
import type { CrmContactDetail } from '@ab/shared';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
  useNavigate: () => vi.fn(),
}));

afterEach(() => mockApi.reset());

const C = t.crm.contacts.web.contact;
const ID = aRow(1).id;
const STUDENT = 'f1000000-0000-4000-8000-000000000009';
const TEACHER = 'f1000000-0000-4000-8000-000000000008';

function show(detail: CrmContactDetail, options: Parameters<typeof renderContacts>[1] = {}) {
  mockApi.answer('GET', `/crm/contacts/${ID}`, detail);
  mockApi.answer('GET', '/crm/tags', { items: [aTag(1), aTag(2)] });
  mockApi.answer('GET', '/crm/fields', { items: [aField(1)] });
  return renderContacts(<ContactPage base="admin" id={ID} />, options);
}

describe('one contact: name, records, chat and notes', () => {
  it('a guardian: the name from the guardian record, linked to the student page', async () => {
    show(
      aDetail({
        name: 'أم يوسف',
        type: 'guardian',
        name_source: 'guardian',
        links: { lead_id: null, guardian_id: aRow(9).id, teacher_id: null },
        student_ids: [STUDENT],
      }),
    );
    expect(await screen.findByText('أم يوسف')).toBeTruthy();
    expect(screen.getByText(C.nameFrom.guardian)).toBeTruthy();
    const links = screen.getAllByRole('link', { name: C.student });
    expect(links.map((a) => a.getAttribute('href'))).toContain(`/admin/students/${STUDENT}`);
  });

  it('a teacher and a lead link to today’s pages', async () => {
    show(
      aDetail({
        name_source: 'teacher',
        links: { lead_id: aRow(5).id, guardian_id: null, teacher_id: TEACHER },
      }),
    );
    const teacher = await screen.findAllByRole('link', { name: C.teacher });
    expect(teacher[0]?.getAttribute('href')).toBe(`/admin/teachers/${TEACHER}`);
    const lead = screen.getByRole('link', { name: C.lead });
    expect(lead.getAttribute('href')).toContain('/admin/leads?page=1&q=+966500000101');
  });

  it('a typed name says so and links nowhere; numbers are grouped left to right', async () => {
    show(
      aDetail({
        name_source: 'typed',
        links: { lead_id: null, guardian_id: null, teacher_id: null },
      }),
    );
    expect(await screen.findByText(C.nameFrom.typed)).toBeTruthy();
    expect(screen.getByText(C.noRecords)).toBeTruthy();
    expect(screen.getByText('+966 50 000 0101').getAttribute('dir')).toBe('ltr');
  });

  it('notes and chat status hidden when the API returns them null (inbox off)', async () => {
    show(
      aDetail({
        notes: null,
        chats: [
          {
            conversation_id: aRow(7).id,
            channel: 'whatsapp',
            phone: '+966500000101',
            status: null,
            assignee: null,
          },
        ],
      }),
    );
    await screen.findByText(C.nameFrom.lead);
    expect(screen.queryByRole('region', { name: C.notes })).toBeNull();
    expect(screen.queryByText(/حالة المحادثة/)).toBeNull();
    const open = screen.getByRole('link', { name: C.openChat });
    expect(open.getAttribute('href')).toContain('/admin/inbox?phone=+966500000101');
  });

  it('notes and chat status shown when the inbox is on', async () => {
    show(
      aDetail({
        notes: [
          {
            id: aRow(8).id,
            body: 'تفضّل معلمة',
            author: { id: aRow(4).id, name: 'هند' },
            created_at: NOW,
          },
        ],
        chats: [
          {
            conversation_id: aRow(7).id,
            channel: 'whatsapp',
            phone: '+966500000101',
            status: 'open',
            assignee: null,
          },
        ],
      }),
    );
    const notes = await screen.findByRole('region', { name: C.notes });
    expect(within(notes).getByText('تفضّل معلمة')).toBeTruthy();
    expect(
      screen.getByText(C.chatStatus.replace('{status}', t.crm.inbox.status.open)),
    ).toBeTruthy();
  });
});
