import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { AuditRepo } from './audit.repo';

const row = { actor_id: null, entity: 'leads', entity_id: 'l1', action: 'status_change' };

describe('AuditRepo', () => {
  it('inserts the row into audit_log as given', async () => {
    const { db, argsOf } = fakeDb({ audit_log: [{}] });
    await new AuditRepo(db).insert(row);
    expect(argsOf('audit_log', 'insert')).toEqual([row]);
  });

  it('throws when the insert fails', async () => {
    const { db } = fakeDb({ audit_log: [{ error: { message: 'boom', code: 'XX000' } }] });
    await expect(new AuditRepo(db).insert(row)).rejects.toThrow(/boom/);
  });
});
