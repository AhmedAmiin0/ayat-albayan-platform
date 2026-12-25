import { describe, expect, it, vi } from 'vitest';
import { AuditService } from '@/common/audit/audit.service';
import { fakeDb } from '@/common/db/testing/fake-db';
import { StaffJournal } from '@/modules/people/staff/records/access/staff-journal';
import { ID } from '@/modules/people/staff/records/tests/staff-records.rows';

const journalOf = () => {
  const { db } = fakeDb({});
  const audit = new AuditService(db);
  const record = vi.spyOn(audit, 'record').mockResolvedValue();
  return { record, journal: new StaffJournal(audit) };
};

describe('StaffJournal', () => {
  it('names the fields that changed and never what they hold', async () => {
    const { record, journal } = journalOf();
    const fields = { own_phone_e164: '+966500000102', job_title: null };
    await journal.write({ actorId: ID.login, entityId: ID.member, action: 'update', fields });
    expect(record.mock.calls).toEqual([
      [
        {
          ...{ actorId: ID.login, entity: 'staff_members', entityId: ID.member },
          ...{ action: 'staff.update', after: { fields: ['own_phone_e164', 'job_title'] } },
        },
      ],
    ]);
    expect(JSON.stringify(record.mock.calls)).not.toContain('+966');
  });
});
