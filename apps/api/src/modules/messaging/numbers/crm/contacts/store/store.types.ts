import type { ConversationChannel, ConversationStatus } from '@ab/catalog';
import type { CrmContactView, CrmFieldKind, CrmHandle } from '@ab/shared';
import type { Database, Json } from '@ab/db';

type Fns = Database['public']['Functions'];

/** One row of crm_contacts_visible (migration 20261229000150). */
export type CrmVisibleRow = Fns['crm_contacts_visible']['Returns'][number];
/** One row of crm_contacts_page: limit + 1 rows, newest contact first. */
export type CrmContactPageRow = Fns['crm_contacts_page']['Returns'][number];
export type CrmContactCountsRow = Fns['crm_contacts_counts']['Returns'][number];

/** crm_contacts_page's filters; `after` is the keyset of the previous page's last row. */
export interface CrmContactPageAsk {
  viewer: string;
  view: CrmContactView;
  search: string | null;
  digits: string | null;
  tag: string | null;
  channel: ConversationChannel | null;
  stage: string | null;
  owner: string | null;
  field: string | null;
  value: string | null;
  after: { at: string | null; id: string } | null;
  limit: number;
}

export interface CrmContactRecord {
  id: string;
  display_name: string | null;
  lead_id: string | null;
  guardian_id: string | null;
  teacher_id: string | null;
}

export interface CrmStudentRecord {
  id: string;
  status: string;
  code: string | null;
  created_at: string;
}

export interface CrmContactChatRecord {
  id: string;
  channel: ConversationChannel;
  external_id: string;
  status: ConversationStatus;
  assignee_id: string | null;
}

export interface CrmContactNoteRecord {
  id: string;
  body: string;
  author_id: string;
  created_at: string;
}

export interface CrmTagRecord {
  id: string;
  name: string;
  color: number;
  archived_at: string | null;
  contacts: number;
}

/** A tag's patch as stored: archiving stamps archived_at, never deletes a contact's tag. */
export interface CrmTagUpdate {
  name?: string;
  color?: number;
  archived_at?: string | null;
}

export interface CrmFieldRecord {
  id: string;
  name: string;
  kind: CrmFieldKind;
  choices: string[];
  archived_at: string | null;
  position: number;
}

export interface CrmFieldUpdate {
  name?: string;
  choices?: string[];
  position?: number;
  archived_at?: string | null;
}

export interface CrmViewRecord {
  id: string;
  name: string;
  filters: Json;
}

/** A write by a person: `by` is the profile written into the event. */
export interface CrmContactsWrite {
  ids: readonly string[];
  by: string;
}

export interface CrmContactCreateWrite {
  name: string | null;
  phone: string | null;
  by: string;
  owner: string | null;
  handles: readonly CrmHandle[];
}

export interface CrmHandleOwner extends CrmHandle {
  contact_id: string;
}

export interface CrmImportRecord {
  id: string;
  created_by: string;
  file_name: string;
  status: string;
  columns: string[];
  row_count: number;
  settings: Json;
  totals: Json;
  created_at: string;
  finished_at: string | null;
}

export interface CrmImportRowRecord {
  row_no: number;
  cells: string[];
  state: string;
  reason: string | null;
}

export interface CrmImportUpload {
  by: string;
  fileName: string;
  columns: string[];
  rows: readonly (readonly string[])[];
}

/** A row the plan holds back: 'invalid' with its reason, or 'skipped' as a repeat. */
export interface CrmHeldRow {
  row_no: number;
  state: 'invalid' | 'skipped';
  reason: string;
}
