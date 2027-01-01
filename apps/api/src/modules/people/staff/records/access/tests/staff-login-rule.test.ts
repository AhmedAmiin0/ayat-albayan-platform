import { STAFF_ROLES, type Permission, type UserRole } from '@ab/catalog';
import { describe, expect, it, vi } from 'vitest';
import { errorCode } from '@/common/http/errors';
import { readerOf } from '@/common/settings/settings.fakes';
import { StaffLoginRule } from '@/modules/people/staff/records/access';
import type { StaffPeopleRepo } from '@/modules/people/staff/records/store';
import { ID, person } from '@/modules/people/staff/records/tests/staff-records.rows';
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
  const ofLogin = vi.fn<StaffPeopleRepo['ofLogin']>().mockResolvedValue(onFile ? person() : null);
  const people = { hasTeacher, ofLogin } as unknown as StaffPeopleRepo;
  const rule = new StaffLoginRule(new HrPartGate(readerOf(HrSettings, switches)), people);
  const link = (...held: Permission[]) =>
    rule.assertMayLink(held, ID.teacher).then(() => 'ok', errorCode);
  const change = (...held: Permission[]) =>
    rule.assertMayChangeSignIn(held, ID.login).then(() => 'ok', errorCode);
  const keeps = (role: UserRole) => rule.keepsFromFamily({ id: ID.login, role });
  return { link, change, keeps, hasTeacher, ofLogin };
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

describe('another way to sign in with a login that has a staff file', () => {
  it('needs staff.papers besides the rights of the users page', async () => {
    const { change, ofLogin } = ruleOver();
    expect(await change('users.write', 'teachers.write', 'staff.write')).toBe(
      'permission_not_held',
    );
    expect(await change('users.write', 'staff.papers')).toBe('ok');
    expect(ofLogin).toHaveBeenCalledWith(ID.login);
  });

  it('changes nothing for a login without a staff file, nor while the part is off', async () => {
    expect(await ruleOver({ onFile: false }).change('users.write')).toBe('ok');
    const { change, ofLogin } = ruleOver({ on: false });
    expect(await change('users.write')).toBe('ok');
    expect(ofLogin).not.toHaveBeenCalled();
  });
});

describe('a staff login that hangs on the record of a family', () => {
  it.each(STAFF_ROLES)('%s: a family code does not open it while it is on file', async (role) => {
    expect(await ruleOver().keeps(role)).toBe(true);
    expect(await ruleOver({ onFile: false }).keeps(role)).toBe(false);
  });

  it.each(['guardian', 'student'] as const)('the login of a %s opens as before', async (role) => {
    const { keeps, ofLogin } = ruleOver();
    expect(await keeps(role)).toBe(false);
    expect(ofLogin).not.toHaveBeenCalled();
  });

  it('changes nothing while the part is off, and reads nothing', async () => {
    const { keeps, ofLogin } = ruleOver({ on: false });
    expect(await keeps('teacher')).toBe(false);
    expect(ofLogin).not.toHaveBeenCalled();
  });
});
