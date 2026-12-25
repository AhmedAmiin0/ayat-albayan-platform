import {
  permissionGroups,
  STAFF_PERMISSION_KEYS,
  type PermissionGroup,
  type RoleUpdate,
  type RoleView,
} from '@ab/catalog';
import { Injectable } from '@nestjs/common';
import { HrPartGate } from '@/modules/platform/hr-gate';
import type { RoleRecord } from './roles.store';

const isStaffRight = (key: string): boolean => STAFF_PERMISSION_KEYS.some((staff) => staff === key);

const withoutStaffRights = (role: RoleView): RoleView => ({
  ...role,
  permissions: role.permissions.filter((key) => !isStaffRight(key)),
});

/**
 * The staff module's rights in the answers about roles (docs/81-hr.md §1): named only while one of
 * its parts is on. Only the answers leave them out; what a role holds and every check on it stay.
 */
@Injectable()
export class StaffRights {
  constructor(private readonly gate: HrPartGate) {}

  /** The sections of the rights matrix (self.* scope keys left out); labels come from i18n. */
  async groups(): Promise<PermissionGroup[]> {
    const named = await this.gate.anyOn();
    return permissionGroups().filter((group) => named || group.area !== 'hr');
  }

  async shown(roles: RoleView[]): Promise<RoleView[]> {
    return (await this.gate.anyOn()) ? roles : roles.map(withoutStaffRights);
  }

  /** While no answer names a staff right, none is given either: nobody could see that it was. */
  async given(sent: readonly string[]): Promise<readonly string[]> {
    return (await this.gate.anyOn()) ? sent : sent.filter((key) => !isStaffRight(key));
  }

  /**
   * The rights a save writes: the ones sent, and the staff rights the role holds that the screen
   * had not read. Whether they are answered follows the switches, which may be pressed while the
   * role is open, so what the screen saw decides and not what is on now.
   */
  async saved(role: RoleRecord, { permissions = [], seen = [] }: RoleUpdate): Promise<string[]> {
    const takenAway = seen.filter((key) => !permissions.includes(key));
    const stay = role.permissions
      .filter(isStaffRight)
      .filter((key) => !takenAway.some((taken) => taken === key));
    return [...(await this.given(permissions)), ...stay];
  }
}
