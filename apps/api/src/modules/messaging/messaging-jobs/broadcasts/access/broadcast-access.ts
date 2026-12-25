import type { Permission } from '@ab/catalog';
import { Injectable } from '@nestjs/common';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { forbidden } from '@/common/http/errors';

/**
 * Who may use «الحملات» (docs/77-crm-campaigns-plan rule 15). The route holds broadcast.send and
 * the section switch; here the admin base role, as the contacts check theirs. SQL checks both
 * again (crm_broadcast_may). Names and numbers also need inbox.read: an admin base reads every
 * chat, so inbox.read alone decides (crm_broadcast_sees).
 */
@Injectable()
export class BroadcastAccess {
  /** 403 broadcasts_forbidden for any base role but admin, whatever its keys. */
  viewer(user: AuthUser): string {
    if (user.role !== 'admin') throw forbidden('broadcasts_forbidden');
    return user.id;
  }

  sees(user: AuthUser): boolean {
    return can(user, 'inbox.read');
  }

  /** 403 `code` unless the caller holds `key`. */
  needs(user: AuthUser, key: Permission, code: string): void {
    if (!can(user, key)) throw forbidden(code);
  }
}
