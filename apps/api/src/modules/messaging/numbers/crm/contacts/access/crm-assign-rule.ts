import { permissionSchema } from '@ab/catalog';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest } from '@/common/http/errors';
import { CrmContactsRepo } from '@/modules/messaging/numbers/crm/contacts/store';
import { CrmContactsAccess } from './crm-contacts-access';

const assignTargetSchema = z.enum(['self', 'other']);

/**
 * docs/77-crm-contacts-plan «Keys»: giving contacts to another person (or to nobody) needs
 * inbox.assign. Taking them yourself without inbox.assign is a claim: inbox.claim, and only
 * contacts no colleague owns; with inbox.assign it is a plain assign.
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

const isClaim = (user: AuthUser, to: string | null): boolean =>
  to === user.id && !can(user, 'inbox.assign');

/** Who may set a contact's owner, and to whom: an enabled admin or salesperson only. */
@Injectable()
export class CrmAssignRule {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly repo: CrmContactsRepo,
  ) {}

  /** 403 without the key, 400 invalid_assignee for anyone who may not own a contact. */
  async check(user: AuthUser, to: string | null): Promise<{ onlyUnassigned: boolean }> {
    const rule = ASSIGN_RULES[isClaim(user, to) ? 'self' : 'other'];
    this.access.needs(user, rule.key, rule.code);
    if (to !== null && !(await this.repo.owners([to])).has(to))
      throw badRequest('invalid_assignee');
    return { onlyUnassigned: rule.onlyUnassigned };
  }
}
