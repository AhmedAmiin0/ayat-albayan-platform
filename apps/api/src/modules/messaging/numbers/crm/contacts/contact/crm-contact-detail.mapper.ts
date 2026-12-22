import {
  crmContactDetailSchema,
  nameSource,
  type CrmContactChat,
  type CrmContactDetail,
  type CrmContactNote,
} from '@ab/shared';
import { asResponse } from '@/common/http/returns';
import { toContactRow } from '@/modules/messaging/numbers/crm/contacts/access';
import { personOf } from '@/modules/messaging/numbers/crm/inbox/access';
import type {
  CrmContactChatRecord,
  CrmContactNoteRecord,
  CrmStudentRecord,
} from '@/modules/messaging/numbers/crm/contacts/store';
import type { CrmDetailParts } from './contact.types';

/** crm_contacts_page's order for a family's stage: its best student's status. */
const STAGE_ORDER: readonly string[] = [
  'active',
  'pending_renewal',
  'trial',
  'pending_subscription',
  'new',
  'paused',
  'expired',
  'churned',
];
const rankOf = (s: CrmStudentRecord): number => {
  const at = STAGE_ORDER.indexOf(s.status);
  return at === -1 ? STAGE_ORDER.length : at;
};

/** The same stage the list shows: the best student's status, else the lead's, else none. */
export function stageOf(students: readonly CrmStudentRecord[], lead: string | null) {
  const best = students.toSorted((a, b) => rankOf(a) - rankOf(b))[0];
  if (best !== undefined) return `student:${best.status}`;
  return lead === null ? null : `lead:${lead}`;
}

const isWhatsapp = (c: CrmContactChatRecord): boolean => c.channel === 'whatsapp';

const chatOf = (c: CrmContactChatRecord, d: CrmDetailParts): CrmContactChat => ({
  conversation_id: c.id,
  channel: c.channel,
  phone: isWhatsapp(c) ? c.external_id : null,
  status: d.inboxOn ? c.status : null,
  assignee: personOf(c.assignee_id, d.people),
});

const noteOf = (n: CrmContactNoteRecord, d: CrmDetailParts): CrmContactNote => ({
  id: n.id,
  body: n.body,
  author: personOf(n.author_id, d.people) ?? { id: n.author_id, name: '' },
  created_at: n.created_at,
});

/** The chats' status only while the inbox is on, notes also need inbox.notes; owner always. */
export function toContactDetail(d: CrmDetailParts): CrmContactDetail {
  return asResponse(crmContactDetailSchema, {
    ...toContactRow(d.row, d.people),
    name_source: nameSource(d.row.links),
    values: d.values,
    chats: d.chats.map((c) => chatOf(c, d)),
    notes: d.notesOn ? d.notes.map((n) => noteOf(n, d)) : null,
    student_ids: d.students.map((s) => s.id),
    server_now: d.serverNow,
  });
}
