import { Inject, Injectable } from '@nestjs/common';
import { isSystemAdminProfile, ROLE_STORE, type RoleStore } from '@/modules/people/roles';

/**
 * Who may change the rule. A permission would be too wide: an academy can give every permission to
 * a role of its own, but nobody can give this role away beside the user pages.
 */
@Injectable()
export class GenderRuleEditor {
  constructor(@Inject(ROLE_STORE) private readonly store: RoleStore) {}

  async may(userId: string): Promise<boolean> {
    const [roles, profiles] = await Promise.all([this.store.roles(), this.store.profiles()]);
    const me = profiles.find((p) => p.id === userId);
    return me !== undefined && isSystemAdminProfile({ roles, profiles }, me);
  }
}
