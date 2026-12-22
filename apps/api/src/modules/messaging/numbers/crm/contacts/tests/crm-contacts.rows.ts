// Rows the contacts' repos answer, for the HTTP tests (test-only). Fake numbers only.
import type {
  CrmContactPageRow,
  CrmVisibleRow,
} from '@/modules/messaging/numbers/crm/contacts/store';

export const C1 = 'c0000000-0000-4000-8000-0000000000c1';
export const C2 = 'c0000000-0000-4000-8000-0000000000c2';
export const C3 = 'c0000000-0000-4000-8000-0000000000c3';
export const C4 = 'c0000000-0000-4000-8000-0000000000c4';
export const TAG = 'd0000000-0000-4000-8000-0000000000d1';
export const FIELD = 'f0000000-0000-4000-8000-0000000000f1';
export const VIEW = 'e0000000-0000-4000-8000-0000000000e1';
export const LIST = 'b0000000-0000-4000-8000-0000000000b1';
const CHAT = '90000000-0000-4000-8000-000000000091';
export const PHONE = '+966500000101';
export const AT = '2026-12-20T08:00:00.000Z';

export const seen = (id: string, more: Partial<CrmVisibleRow> = {}): CrmVisibleRow => ({
  contact_id: id,
  owner_id: null,
  last_contact_at: AT,
  has_chat: true,
  ...more,
});

export const pageRow = (id: string, more: Partial<CrmContactPageRow> = {}): CrmContactPageRow => ({
  contact_id: id,
  display_name: 'ولي أمر',
  lead_id: null,
  guardian_id: null,
  teacher_id: null,
  owner_id: null,
  last_contact_at: AT,
  phones: [PHONE],
  handles: [],
  tag_ids: [],
  stage: null,
  student_code: null,
  ...more,
});

export const record = (id: string) => ({
  id,
  display_name: 'ولي أمر',
  lead_id: null,
  guardian_id: null,
  teacher_id: null,
});

export const chat = (status: 'open' | 'closed' = 'open') => ({
  id: CHAT,
  channel: 'whatsapp' as const,
  external_id: PHONE,
  status,
  assignee_id: null,
});
