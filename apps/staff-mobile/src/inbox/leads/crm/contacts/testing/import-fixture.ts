import type { CrmImport } from '@ab/shared';
import { SERVER_NOW } from './contacts-test-kit';

export const IMPORT_ID = 'e1000000-0000-4000-8000-000000000001';

export const importOf = (patch: Partial<CrmImport> = {}): CrmImport => ({
  id: IMPORT_ID,
  file_name: 'leads.csv',
  status: 'uploaded',
  columns: ['Name', 'Phone'],
  samples: ['أم يوسف', '0500000101'],
  guesses: [{ kind: 'name' }, { kind: 'phone' }],
  row_count: 2,
  summary: null,
  totals: null,
  rule: null,
  created_at: SERVER_NOW,
  finished_at: null,
  ...patch,
});
