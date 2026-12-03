import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CommissionBellRepo } from '@/modules/finance/subscriptions/money/commission-bell.repo';

describe('CommissionBellRepo', () => {
  it('reads the commission audit rows of the last five minutes', async () => {
    const { db, argsOf } = fakeDb({ audit_log: [{ data: [] }] });
    await new CommissionBellRepo(db).freshEvents(new Date('2026-10-29T16:42:20Z'));
    expect(argsOf('audit_log', 'gte')).toEqual(['at', '2026-10-29T16:37:20.000Z']);
  });

  it('throws when the audit read fails', async () => {
    const { db } = fakeDb({ audit_log: [{ error: { message: 'boom', code: 'XX000' } }] });
    await expect(new CommissionBellRepo(db).freshEvents(new Date())).rejects.toThrow(/boom/);
  });
});
