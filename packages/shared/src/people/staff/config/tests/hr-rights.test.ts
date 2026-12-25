import { permissionGroups, STAFF_PERMISSION_KEYS } from '@ab/catalog';
import type * as Settings from '@ab/settings';
import { SETTING_DEFAULTS, type HrPart, type HrSwitches } from '@ab/settings';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { shownPermissionGroups } from '../hr-rights';

const built = vi.hoisted(() => ({ also: [] as string[] }));
vi.mock('@ab/settings', async (orig) => {
  const real = await orig<typeof Settings>();
  const hrPartBuilt = (part: HrPart) => real.hrPartBuilt(part) || built.also.includes(part);
  return { ...real, hrPartBuilt };
});
afterEach(() => {
  built.also = [];
});

const switches = (on: Partial<HrSwitches> = {}): HrSwitches => ({ ...SETTING_DEFAULTS, ...on });
const STAFF_FILE = { hr_enabled: true, hr_staff_file_enabled: true };
const staffRights = (on: Partial<HrSwitches>) =>
  shownPermissionGroups(switches(on)).find(({ area }) => area === 'hr')?.keys;
const FILES_AND_LEAVE = STAFF_PERMISSION_KEYS.filter((key) => key.startsWith('staff.'));

describe('the rights the matrix of roles shows (docs/81 §4)', () => {
  it('every part off: the sections without the staff rights, each as it stands', () => {
    const others = permissionGroups().filter(({ area }) => area !== 'hr');
    expect(shownPermissionGroups(switches())).toEqual(others);
  });

  it.each([
    ['the staff file', STAFF_FILE],
    ['the leave and its lessons alone', { hr_leave_lessons_enabled: true }],
  ])('%s on: the staff rights are there, without those of the pay run', (_part, on) => {
    expect(staffRights(on)).toEqual(FILES_AND_LEAVE);
    expect(shownPermissionGroups(switches(on)).map(({ area }) => area)).toEqual(
      permissionGroups().map(({ area }) => area),
    );
  });

  it.each([
    ['the module alone', { hr_enabled: true }],
    ['a part that waits for the module', { hr_staff_file_enabled: true }],
  ])('%s is no part that works', (_what, on) => {
    expect(staffRights(on)).toBeUndefined();
  });

  it('once the pay run is built its rights are there with any part that is on', () => {
    built.also = ['pay_run'];
    expect(staffRights(STAFF_FILE)).toEqual(STAFF_PERMISSION_KEYS);
    expect(staffRights({})).toBeUndefined();
  });
});
