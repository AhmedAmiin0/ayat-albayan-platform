import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ReportsRepo } from '@/modules/reporting/reports/shared/reports.repo';

describe("ReportsRepo.rerenderPdf: a submitted report's files changed", () => {
  it('sets a built or failed PDF back to pending, clearing the old error', async () => {
    const { db, calls, argsOf } = fakeDb({ lesson_reports: [{ data: null }] });
    await new ReportsRepo(db).rerenderPdf('r1');
    expect(argsOf('lesson_reports', 'update')).toEqual([
      { pdf_status: 'pending', pdf_error: null },
    ]);
    const filters = calls.filter((c) => c.method === 'eq' || c.method === 'in').map((c) => c.args);
    expect(filters).toEqual([
      ['id', 'r1'],
      ['status', 'submitted'],
      ['pdf_status', ['ready', 'failed']],
    ]);
  });

  it('throws when the write fails', async () => {
    const { db } = fakeDb({ lesson_reports: [{ error: { code: 'XX000', message: 'boom' } }] });
    await expect(new ReportsRepo(db).rerenderPdf('r1')).rejects.toThrow();
  });
});
