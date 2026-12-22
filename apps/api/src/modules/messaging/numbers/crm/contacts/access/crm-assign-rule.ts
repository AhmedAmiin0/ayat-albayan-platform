import { permissionSchema } from '@ab/catalog';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest } from '@/common/http/errors';
import { CrmContactsRepo } from '@/modules/messaging/numbers/crm/contacts/store';
import { CrmContactsAccess } from './crm-contacts-access';

const assignTargetSchema = z.enum(['self', 'other']);

/**
 * docs/77-crm-contacts-plan «Keys»: giving contacts to another person (or to nobody) needs
 * inbox.assign; taking them yourself needs inbox.claim and takes only the chats nobody holds.
 */
const ASSIGN_RULES = z
  .record(
    assignTargetSchema,
    z.object({ key: permissionSchema, code: z.string(), onlyUnassigned: z.boolean() }),
  )
  .readonly()
  .decode({
    self: { key: 'inbox.claim', code: 'claim_not_allowed', onlyUnassigned: true },
    other: { key: 'inbox.assign', code: 'assign_not_allowed', onlyUnassigned: false },
  });

/** Who may set a contact's owner, and to whom: an enabled admin or salesperson only. */
@Injectable()
export class CrmAssignRule {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly repo: CrmContactsRepo,
  ) {}

  /** 403 without the key, 400 invalid_assignee for anyone who may not own a contact. */
  async check(user: AuthUser, to: string | null): Promise<{ onlyUnassigned: boolean }> {
    const rule = ASSIGN_RULES[to === user.id ? 'self' : 'other'];
    this.access.needs(user, rule.key, rule.code);
    if (to !== null && !(await this.repo.owners([to])).has(to))
      throw badRequest('invalid_assignee');
    return { onlyUnassigned: rule.onlyUnassigned };
  }
}
