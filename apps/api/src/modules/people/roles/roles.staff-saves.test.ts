import type { RoleUpdate } from '@ab/catalog';
import type { HrSwitches } from '@ab/settings';
import { describe, expect, it } from 'vitest';
import { profile, rolesHarness } from './roles.fakes';

// Whether the answers name the staff rights follows the switches (docs/81-hr.md §1), and a switch
// may be pressed while a role is open: a save takes away only what its screen had shown.

const ID = 'custom-1';
const PART_ON = { hr_leave_lessons_enabled: true };

const custom = {
  id: ID,
  key: 'custom-0a1b2c3d',
  name_ar: 'شؤون الموظفين',
  name_en: null,
  base_role: 'assistant' as const,
  is_system: false,
  permissions: ['students.read', 'staff.read', 'staff.papers'],
};

describe('a role saved from what a screen had read', () => {
  const OFF = {};
  const READ = ['students.read'] as const;
  const save = async (on: Partial<HrSwitches>, input: Omit<RoleUpdate, 'name_en'>) => {
    const h = rolesHarness([profile('owner', 'admin')], on);
    h.store.rolesData.push({ ...custom, permissions: [...custom.permissions] });
    await h.svc.update(ID, { ...input, actorId: 'owner' });
    return h.store.rolesData.find((role) => role.id === ID)?.permissions;
  };

  it.each([
    ['still off', OFF],
    ['switched on meanwhile', PART_ON],
  ])('a staff right the screen never saw stays, the parts %s', async (_name, on) => {
    const asked = { permissions: [...READ], seen: [...READ] };
    expect(await save(on, asked)).toEqual(custom.permissions);
  });

  it('an app that does not say what it saw saw none of them', async () => {
    expect(await save(PART_ON, { permissions: [...READ] })).toEqual(custom.permissions);
  });

  it.each([
    ['on', PART_ON],
    ['switched off meanwhile', OFF],
  ])('a staff right that was seen and left out is taken away, the parts %s', async (_name, on) => {
    const seen = ['students.read', 'staff.read', 'staff.papers'] as const;
    const asked = {
      permissions: ['students.read' as const, 'staff.read' as const],
      seen: [...seen],
    };
    expect(await save(on, asked)).toEqual(['students.read', 'staff.read']);
  });

  it('any other right left out is taken away, seen or not', async () => {
    expect(await save(PART_ON, { permissions: [], seen: [] })).toEqual([
      'staff.read',
      'staff.papers',
    ]);
  });
});

describe('a staff right sent while every part is off', () => {
  const asked = ['students.read', 'staff.write'] as const;

  it('is not given to a role: no answer could show it', async () => {
    const h = rolesHarness([profile('owner', 'admin')]);
    h.store.rolesData.push({ ...custom, permissions: ['students.read', 'staff.read'] });
    await h.svc.update(ID, { permissions: [...asked], seen: ['students.read'], actorId: 'owner' });
    const role = h.store.rolesData.find(({ id }) => id === ID);
    expect(role?.permissions).toEqual(['students.read', 'staff.read']);
  });

  it.each([
    ['is not given to a new role', {}, ['students.read']],
    ['with a part on it is', PART_ON, [...asked]],
  ])('%s', async (_name, on, permissions) => {
    const h = rolesHarness([profile('owner', 'admin')], on);
    const input = { name_ar: 'المكتب', base_role: 'assistant' as const, permissions: [...asked] };
    const { id } = await h.svc.create(input, 'owner');
    expect(h.store.rolesData.find((role) => role.id === id)?.permissions).toEqual(permissions);
  });
});
