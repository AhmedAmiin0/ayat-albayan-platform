import {
  permissionGroups,
  STAFF_PERMISSION_KEYS,
  type PermissionGroup,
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

  /**
   * The rights a save writes: the ones sent and, while the answers leave the staff rights out,
   * those the role holds. The screen could not show them, so their absence is no wish to drop them.
   */
  async kept(role: RoleRecord, sent: readonly string[]): Promise<readonly string[]> {
    if (await this.gate.anyOn()) return sent;
    return [...sent, ...role.permissions.filter(isStaffRight)];
  }
}
