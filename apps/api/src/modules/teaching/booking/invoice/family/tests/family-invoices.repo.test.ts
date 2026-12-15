import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { IDS } from '@/modules/teaching/booking/booking.fakes';
import { FamilyInvoicesRepo } from '@/modules/teaching/booking/invoice/family';

const REQ = 'c1111111-1111-4111-8111-111111111111';
const ROW = {
  rule_id: 'R1',
  kind: 'package' as const,
  storage_path: `${REQ}/b.png`,
  mime: 'image/png',
  size_bytes: 9,
  source: 'upload' as const,
  message_id: null,
  client_request_id: REQ,
  guardian_id: IDS.g2,
  created_by: 'actor',
};

describe('FamilyInvoicesRepo (R-PAY-03)', () => {
  it('reads the families this request already stored, never the first family (null guardian)', async () => {
    const { db, argsOf, calls } = fakeDb({ invoices: [{ data: [{ guardian_id: IDS.g2 }] }] });
    expect(await new FamilyInvoicesRepo(db).storedFamilies(REQ)).toEqual([IDS.g2]);
    expect(argsOf('invoices', 'select')).toEqual(['guardian_id']);
    expect(argsOf('invoices', 'eq')).toEqual(['client_request_id', REQ]);
    expect(calls.find((c) => c.method === 'not')?.args).toEqual(['guardian_id', 'is', null]);
  });

  it('inserts every family in one call, a repeat of a family and request ignored', async () => {
    const { db, argsOf, trips } = fakeDb({ invoices: [{}] });
    await new FamilyInvoicesRepo(db).insert([ROW, { ...ROW, guardian_id: IDS.g1 }]);
    expect(trips).toEqual(['invoices']);
    const [rows, opts] = argsOf('invoices', 'upsert') ?? [];
    expect(rows).toHaveLength(2);
    expect(opts).toEqual({ onConflict: 'client_request_id,guardian_id', ignoreDuplicates: true });
  });

  it('a failed insert throws (the booking answers 500, a replay stores it again)', async () => {
    const { db } = fakeDb({ invoices: [{ error: { code: '42501', message: 'denied' } }] });
    await expect(new FamilyInvoicesRepo(db).insert([ROW])).rejects.toBeTruthy();
  });

  it('nothing to insert makes no round trip', async () => {
    const { db, trips } = fakeDb({});
    await new FamilyInvoicesRepo(db).insert([]);
    expect(trips).toEqual([]);
  });
});
