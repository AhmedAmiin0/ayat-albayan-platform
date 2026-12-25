import {
  permissionGroups,
  permissionSchema,
  type Permission,
  type PermissionGroup,
} from '@ab/catalog';
import { HR_PARTS, hrPartBuilt, hrPartOn, hrPartSchema, type HrSwitches } from '@ab/settings';
import { z } from 'zod';

/** The rights that do nothing before their part is built; any other goes with the first part on. */
const PART_OF_RIGHT = z.partialRecord(permissionSchema, hrPartSchema).readonly().decode({
  'staffpay.read': 'pay_run',
  'staffpay.write': 'pay_run',
  'staffpay.approve': 'pay_run',
});

function hasUse(right: Permission): boolean {
  const part = PART_OF_RIGHT[right];
  return part === undefined || hrPartBuilt(part);
}

const staffAreaShown = (values: HrSwitches): boolean =>
  HR_PARTS.some((part) => hrPartOn(values, part));

/**
 * The sections a role is given its rights from: the staff rights only while a part of HR is on
 * (docs/81-hr.md §4). A role may hold one that is not shown; saving must keep it.
 */
export const shownPermissionGroups = (values: HrSwitches): PermissionGroup[] =>
  permissionGroups()
    .filter(({ area }) => area !== 'hr' || staffAreaShown(values))
    .map(({ area, keys }) => ({ area, keys: keys.filter(hasUse) }));
