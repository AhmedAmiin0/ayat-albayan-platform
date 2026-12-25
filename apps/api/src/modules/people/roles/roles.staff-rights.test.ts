import { STAFF_PERMISSION_KEYS } from '@ab/catalog';
import type { HrSwitches } from '@ab/settings';
import { beforeEach, describe, expect, it } from 'vitest';
import { profile, rolesHarness, staffRights } from './roles.fakes';

// An app from before the staff module reads roles and rights by a closed list of keys, so none of
// the module's is answered until one of its parts is on (docs/81-hr.md §1).

const ID = 'custom-1';
const PART_ON = { hr_leave_lessons_enabled: true };
const NOTHING_ON = [
  ['every switch off', {}],
  ['the module alone', { hr_enabled: true }],
  ['a part whose file is off', { hr_enabled: true, hr_pay_run_enabled: true }],
] as const;

const custom = {
  id: ID,
  key: 'custom-0a1b2c3d',
  name_ar: 'شؤون الموظفين',
  name_en: null,
  base_role: 'assistant' as const,
  is_system: false,
  permissions: ['students.read', 'staff.read', 'staff.papers'],
};
const isStaffKey = (key: string) => STAFF_PERMISSION_KEYS.some((staff) => staff === key);

describe('roles while no part of the staff module is on', () => {
  let switches: Partial<HrSwitches>;
  let h: ReturnType<typeof rolesHarness>;
  beforeEach(() => {
    switches = {};
    h = rolesHarness([profile('owner', 'admin')], switches);
    h.store.rolesData.push({ ...custom, permissions: [...custom.permissions] });
  });
  const stored = () => h.store.rolesData.find((role) => role.id === ID)?.permissions;
  const answered = async () => (await h.svc.list()).flatMap((role) => role.permissions);

  it.each(NOTHING_ON)('%s: no role answers a staff right, not even the admin’s', async (_n, on) => {
    Object.assign(switches, on);
    expect((await answered()).filter(isStaffKey)).toEqual([]);
    expect(await answered()).toContain('students.read');
  });

  it('one part on: they are answered', async () => {
    Object.assign(switches, PART_ON);
    const roles = await h.svc.list();
    const [admin] = roles;
    expect(admin?.permissions.filter(isStaffKey)).toEqual([...STAFF_PERMISSION_KEYS]);
    expect(roles.find((role) => role.id === ID)?.permissions).toEqual(custom.permissions);
  });

  it('a role saved from a screen that could not show its staff rights keeps them', async () => {
    const [shown] = (await h.svc.list()).filter((role) => role.id === ID);
    expect(shown?.permissions).toEqual(['students.read']);
    const permissions = [...(shown?.permissions ?? []), 'reports.read' as const];
    const saved = await h.svc.update(ID, { permissions, actorId: 'owner' });
    expect(saved.permissions).toEqual(['students.read', 'reports.read']);
    expect([...(stored() ?? [])].sort()).toEqual([...custom.permissions, 'reports.read'].sort());
    expect(h.audit.rows).toMatchObject([
      { before: { permissions: custom.permissions }, after: { permissions: stored() } },
    ]);
    Object.assign(switches, PART_ON);
    expect((await answered()).filter(isStaffKey)).toContain('staff.papers');
  });

  it('one part on: the screen shows them, so leaving them out takes them away', async () => {
    Object.assign(switches, PART_ON);
    await h.svc.update(ID, { permissions: ['students.read'], actorId: 'owner' });
    expect(stored()).toEqual(['students.read']);
  });

  it('a rename touches no right and answers none of them', async () => {
    const renamed = await h.svc.update(ID, { name_ar: 'المكتب', actorId: 'owner' });
    expect(renamed.permissions).toEqual(['students.read']);
    expect(stored()).toEqual(custom.permissions);
  });

  it('what the screen cannot show still counts: giving such a role needs its rights', async () => {
    const office = { ...custom, id: 'office', key: 'custom-00000001' };
    h.store.rolesData.push({ ...office, permissions: ['roles.manage', 'students.read'] });
    h.store.profilesData.push(profile('lead', 'assistant', 'office'), profile('s1', 'sales'));
    const given = h.svc.assign({ userId: 's1', roleId: ID, actorId: 'lead' });
    await expect(given).rejects.toMatchObject({ response: { code: 'permission_not_held' } });
  });
});

describe('the sections of the matrix', () => {
  const areas = async (switches: Partial<HrSwitches>) =>
    (await staffRights(switches).groups()).map((group) => group.area);

  it.each(NOTHING_ON)('%s: the staff section is left out', async (_name, switches) => {
    expect(await areas(switches)).not.toContain('hr');
    expect(await areas(switches)).toContain('people');
  });

  it('one part on: it is there', async () => {
    expect(await areas(PART_ON)).toContain('hr');
  });
});
