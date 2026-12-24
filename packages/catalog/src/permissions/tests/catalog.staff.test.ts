import { describe, expect, it } from 'vitest';
import { defaultGrantsOf, permissionGroups } from '../catalog';
import { STAFF_PERMISSION_KEYS } from '../catalog.staff';
import { USER_ROLES } from '../roles';

const staffKeysOf = (role: (typeof USER_ROLES)[number]) =>
  defaultGrantsOf(role).filter((key) => STAFF_PERMISSION_KEYS.some((k) => k === key));

describe('the staff permission keys (docs/81-hr.md §4)', () => {
  it('are the eight keys of the hr area, in the order of the matrix', () => {
    expect(permissionGroups().find((g) => g.area === 'hr')?.keys).toEqual([
      'staff.read',
      'staff.write',
      'staff.papers',
      'staff.leave',
      'staff.health',
      'staffpay.read',
      'staffpay.write',
      'staffpay.approve',
    ]);
  });

  it('are held by the system admin', () => {
    expect(staffKeysOf('admin')).toEqual([...STAFF_PERMISSION_KEYS]);
  });

  it.each(USER_ROLES.filter((role) => role !== 'admin'))('give %s none by default', (role) => {
    expect(staffKeysOf(role)).toEqual([]);
  });
});
