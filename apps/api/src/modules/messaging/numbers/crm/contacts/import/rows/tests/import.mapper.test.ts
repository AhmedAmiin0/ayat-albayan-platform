import { describe, expect, it } from 'vitest';
import type { CrmImportRecord } from '@/modules/messaging/numbers/crm/contacts/store';
import { toImport } from '@/modules/messaging/numbers/crm/contacts/import/rows';

const RECORD: CrmImportRecord = {
  id: '70000000-0000-4000-8000-000000000071',
  created_by: 'a0000000-0000-4000-8000-000000000001',
  file_name: 'a.csv',
  status: 'uploaded',
  columns: ['name', 'phone'],
  row_count: 1,
  settings: {},
  totals: {},
  created_at: '2026-12-20T08:00:00.000Z',
  finished_at: null,
};
const VIEW = { samples: [], fields: [], repeated: 0 };

describe('toImport: the saved duplicate rule (the run report names it)', () => {
  it('is null before any choice is saved', () => {
    expect(toImport(RECORD, VIEW).rule).toBeNull();
  });

  it('is the rule the import was previewed and run with', () => {
    const settings = { mapping: [{ kind: 'name' }, { kind: 'phone' }], rule: 'replace' };
    expect(toImport({ ...RECORD, status: 'finished', settings }, VIEW).rule).toBe('replace');
  });
});
