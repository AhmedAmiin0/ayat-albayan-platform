import { expect, it, vi } from 'vitest';
import type { StaffAccess } from '@/modules/people/staff/records/access';
import type { StaffFileView } from '@/modules/people/staff/records/shown';
import { ID, person } from '@/modules/people/staff/records/tests/staff-records.rows';
import type { StaffMemberWriter } from '@/modules/people/staff/records/file/staff-member.writer';
import { StaffFileService } from '@/modules/people/staff/records/file/staff-file.service';

it('a caller without a list of rights gives nobody a login', async () => {
  const access = { toWrite: vi.fn(async () => person()) } as unknown as StaffAccess;
  const writer = { patch: vi.fn() };
  const service = new StaffFileService(
    access,
    {} as StaffFileView,
    writer as unknown as StaffMemberWriter,
  );
  const caller = { id: ID.login, email: null, role: 'sales' as const };
  const giving = service.patch(ID.member, { profile_id: ID.login, version: 1 }, caller);
  await expect(giving).rejects.toMatchObject({ status: 403 });
  expect(writer.patch).not.toHaveBeenCalled();
});
