import { Injectable } from '@nestjs/common';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { forbidden } from '@/common/http/errors';

/**
 * Who may do what with «الأتمتة» (docs/77-crm-automations-plan rule 15): automation.manage (the
 * admin role holds it; a custom role only when granted), checked again in SQL. A teacher never
 * sees an automation, a run or its reason, whatever its keys say.
 */
@Injectable()
export class AutomationsAccess {
  assertManage(user: AuthUser): void {
    if (user.role === 'teacher' || !can(user, 'automation.manage'))
      throw forbidden('automation_forbidden');
  }

  /** The log shows names only to who may read the inbox. */
  readsNames(user: AuthUser): boolean {
    return can(user, 'inbox.read');
  }

  /** «أوقف الأتمتة لهذا العميل»: inbox.send, never a teacher. */
  assertSends(user: AuthUser): void {
    if (user.role === 'teacher' || !can(user, 'inbox.send'))
      throw forbidden('automation_forbidden');
  }
}
