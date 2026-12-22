import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CrmImportRowsRepo } from '@/modules/messaging/numbers/crm/contacts/store/crm-import-rows.repo';

const ID = '70000000-0000-4000-8000-000000000071';

describe('CrmImportRowsRepo.all', () => {
  it("'held' reads the invalid rows and the academy's own numbers the run skipped", async () => {
    const { db, calls } = fakeDb({ contact_import_rows: [{ data: [] }] });
    await new CrmImportRowsRepo(db).all(ID, 'held');
    expect(calls.map((c) => [c.method, ...c.args])).toContainEqual([
      'or',
      'state.eq.invalid,reason.eq.academy_number',
    ]);
  });
});
