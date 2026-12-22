import { systemPermissionsOf, type UserRole } from '@ab/catalog';
import type { CrmContactDetail, CrmContactRow, CrmField, CrmSavedView, CrmTag } from '@ab/shared';
import type { QueryClient } from '@tanstack/react-query';
import { pathKey } from '@ab/mobile-kit';
import type { MockCall } from '@ab/testing/mock-call';
import { createTestQueryClient, seedPublicConfig } from '@/test/query';

// Plain fixtures until the shared builders (aContactRow, aTag, aField) land in @ab/shared/testing.

export const ME = 'a1000000-0000-4000-8000-0000000000aa';
export const SERVER_NOW = '2026-12-18T07:00:00.000Z';
export const PHONE = '+966500000101';
export const ID = (n: number) => `c1000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const TAG_ID = 't1000000-0000-4000-8000-000000000001';
export const FIELD_ID = 'f1000000-0000-4000-8000-000000000001';

interface Signed {
  on?: boolean;
  inbox?: boolean;
  role?: UserRole;
  /** Defaults to the role's system keys. */
  keys?: readonly string[];
}

/** A client signed in as `role`, with crm_contacts_enabled `on`. */
export function contactsClient({ on = true, inbox = false, role = 'admin', keys }: Signed = {}) {
  const client: QueryClient = createTestQueryClient();
  seedPublicConfig(client, { crm_contacts_enabled: on, crm_inbox_enabled: inbox });
  const permissions = keys ?? systemPermissionsOf(role);
  client.setQueryData(pathKey('/auth/me'), { id: ME, role, permissions });
  return client;
}

export const rowOf = (patch: Partial<CrmContactRow> = {}): CrmContactRow => ({
  id: ID(1),
  name: 'أم يوسف',
  type: 'lead',
  links: { lead_id: null, guardian_id: null, teacher_id: null },
  phones: [PHONE],
  handles: [],
  channels: ['whatsapp'],
  stage: 'lead:new',
  student_code: null,
  tag_ids: [],
  owner: null,
  last_contact_at: SERVER_NOW,
  ...patch,
});

export const detailOf = (patch: Partial<CrmContactDetail> = {}): CrmContactDetail => ({
  ...rowOf(),
  name_source: 'typed',
  values: [],
  chats: [],
  notes: null,
  student_ids: [],
  server_now: SERVER_NOW,
  ...patch,
});

export const tagOf = (patch: Partial<CrmTag> = {}): CrmTag => ({
  id: TAG_ID,
  name: 'إعلان',
  color: 2,
  archived: false,
  contacts: 3,
  ...patch,
});

export const fieldOf = (patch: Partial<CrmField> = {}): CrmField => ({
  id: FIELD_ID,
  name: 'اسم الطالب',
  kind: 'text',
  choices: [],
  archived: false,
  position: 0,
  ...patch,
});

export const viewOf = (patch: Partial<CrmSavedView> = {}): CrmSavedView => ({
  id: 'v1000000-0000-4000-8000-000000000001',
  name: 'متابعة',
  filters: { view: 'leads' },
  ...patch,
});

export const pageOf = (items: CrmContactRow[], next: string | null = null) => ({
  items,
  next_cursor: next,
  server_now: SERVER_NOW,
});

interface Answers {
  page?: ReturnType<typeof pageOf>;
  detail?: CrmContactDetail;
  tags?: CrmTag[];
  fields?: CrmField[];
  views?: CrmSavedView[];
  people?: { id: string; name: string }[];
}

/** A colleague the owner pickers offer after «أنا». */
export const COLLEAGUE = { id: 'a1000000-0000-4000-8000-0000000000bb', name: 'منى' };

const noAnswers = (): Required<Answers> => ({
  page: pageOf([]),
  detail: detailOf(),
  tags: [],
  fields: [],
  views: [],
  people: [{ id: ME, name: 'أنا نفسي' }, COLLEAGUE],
});

/** The contacts routes' answers; every other read answers an empty page, a write nothing. */
export function answerContacts(api: MockCall, given: Answers = {}): void {
  const a = { ...noAnswers(), ...given };
  api.answer('GET', '/crm/contacts', a.page);
  api.answer('GET', '/crm/contacts/counts', { all: 1506, leads: 40, guardians: 12, unowned: 7 });
  api.answer('GET', `/crm/contacts/${a.detail.id}`, a.detail);
  api.answer('GET', '/crm/tags', { items: a.tags });
  api.answer('GET', '/crm/fields', { items: a.fields });
  api.answer('GET', '/crm/contact-views', { items: a.views });
  api.answer('GET', '/chat-lists', []);
  api.answer('GET', '/crm/contacts/people', { items: a.people });
  api.onRead(async () => ({ items: [], total: 0, page: 1, pageSize: 25 }));
  api.onWrite(async () => undefined);
}

/** Every request to the contacts section's routes. */
export const contactsRequests = (api: MockCall) =>
  api
    .requests()
    .filter((r) => /^\/crm\/(contacts|tags|fields|contact-views|contact-imports)/.test(r.path));
