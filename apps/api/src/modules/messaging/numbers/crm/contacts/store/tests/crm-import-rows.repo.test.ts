import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CrmImportRowsRepo } from '@/modules/messaging/numbers/crm/contacts/store/crm-import-rows.repo';

const ID = '70000000-0000-4000-8000-000000000071';

describe('CrmImportRowsRepo.all', () => {
  it("'held' reads the rows stored invalid, the academy's own numbers among them", async () => {
    const { db, calls } = fakeDb({ contact_import_rows: [{ data: [] }] });
    await new CrmImportRowsRepo(db).all(ID, 'held');
    const read = calls.map((c) => [c.method, ...c.args]);
    expect(read).toContainEqual(['eq', 'state', 'invalid']);
    expect(read.some(([method]) => method === 'or')).toBe(false);
  });
});
