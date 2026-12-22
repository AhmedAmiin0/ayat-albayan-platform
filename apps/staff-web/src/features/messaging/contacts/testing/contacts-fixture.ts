import type {
  CrmContactDetail,
  CrmContactRow,
  CrmField,
  CrmImport,
  CrmSavedView,
  CrmTag,
} from '@ab/shared';

// Tests only: the contacts screens' rows, built from one default each (fake numbers only).

export const NOW = '2026-12-22T09:00:00.000Z';

const uuid = (prefix: string, n: number): string =>
  `${prefix}0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const aRow = (n: number, patch: Partial<CrmContactRow> = {}): CrmContactRow => ({
  id: uuid('c', n),
  name: `جهة ${n}`,
  type: 'lead',
  links: { lead_id: uuid('d', n), guardian_id: null, teacher_id: null },
  phones: [`+9665000001${String(n).padStart(2, '0')}`],
  handles: [],
  channels: ['whatsapp'],
  stage: 'lead:new',
  student_code: null,
  tag_ids: [],
  owner: null,
  last_contact_at: NOW,
  ...patch,
});

export const aDetail = (patch: Partial<CrmContactDetail> = {}): CrmContactDetail => ({
  ...aRow(1),
  name_source: 'lead',
  values: [],
  chats: [],
  notes: null,
  student_ids: [],
  server_now: NOW,
  ...patch,
});

export const aTag = (n: number, patch: Partial<CrmTag> = {}): CrmTag => ({
  id: uuid('a', n),
  name: `وسم ${n}`,
  color: n % 6,
  archived: false,
  contacts: n,
  ...patch,
});

export const aField = (n: number, patch: Partial<CrmField> = {}): CrmField => ({
  id: uuid('f', n),
  name: `حقل ${n}`,
  kind: 'text',
  choices: [],
  archived: false,
  position: n,
  ...patch,
});

export const aView = (n: number, patch: Partial<CrmSavedView> = {}): CrmSavedView => ({
  id: uuid('b', n),
  name: `عرض ${n}`,
  filters: { view: 'leads' },
  ...patch,
});

export const anImport = (patch: Partial<CrmImport> = {}): CrmImport => ({
  id: uuid('e', 1),
  file_name: 'leads.csv',
  status: 'uploaded',
  columns: ['Name', 'Phone', 'Created'],
  samples: ['أم سلمى', '0500000101', '2026-11-02'],
  guesses: [{ kind: 'name' }, { kind: 'phone' }, { kind: 'ignore' }],
  row_count: 12,
  summary: null,
  totals: null,
  rule: null,
  created_at: NOW,
  finished_at: null,
  ...patch,
});

export const COUNTS = { all: 40, leads: 30, guardians: 9, unowned: 12 };
