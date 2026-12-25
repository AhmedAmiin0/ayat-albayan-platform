import type { Permission } from '@ab/catalog';
import { describe, expect, it, vi } from 'vitest';
import { errorCode } from '@/common/http/errors';
import { readerOf } from '@/common/settings/settings.fakes';
import { StaffLoginRule } from '@/modules/people/staff/records/access';
import type { StaffPeopleRepo } from '@/modules/people/staff/records/store';
import { ID } from '@/modules/people/staff/records/tests/staff-records.rows';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { HrSettings } from '@/modules/platform/hr-gate/hr.settings';

// The row of a teacher takes the login the teacher gets, and that login reads its papers.

interface Scene {
  on?: boolean;
  onFile?: boolean;
}

function ruleOver({ on = true, onFile = true }: Scene = {}) {
  const switches = { hr_enabled: true, hr_staff_file_enabled: on };
  const hasTeacher = vi.fn<StaffPeopleRepo['hasTeacher']>().mockResolvedValue(onFile);
  const people = { hasTeacher } as unknown as StaffPeopleRepo;
  const rule = new StaffLoginRule(new HrPartGate(readerOf(HrSettings, switches)), people);
  const link = (...held: Permission[]) =>
    rule.assertMayLink(held, ID.teacher).then(() => 'ok', errorCode);
  return { link, hasTeacher };
}

describe('linking a login to a teacher who has a staff file', () => {
  it('needs staff.papers besides the rights of the users page', async () => {
    const { link } = ruleOver();
    expect(await link('users.write', 'teachers.write', 'staff.write')).toBe('permission_not_held');
    expect(await link('users.write', 'teachers.write', 'staff.papers')).toBe('ok');
  });

  it('changes nothing for a teacher without a staff file', async () => {
    expect(await ruleOver({ onFile: false }).link('users.write')).toBe('ok');
  });

  it('changes nothing while the part is off, and reads nothing', async () => {
    const { link, hasTeacher } = ruleOver({ on: false });
    expect(await link('users.write')).toBe('ok');
    expect(hasTeacher).not.toHaveBeenCalled();
  });
});
