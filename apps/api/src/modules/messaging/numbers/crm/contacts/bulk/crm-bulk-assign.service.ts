import type { CrmBulkAssign, CrmBulkResult } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { CrmAssignRule, CrmContactsAccess } from '@/modules/messaging/numbers/crm/contacts/access';
import {
  CrmContactPartsRepo,
  CrmContactWritesRepo,
} from '@/modules/messaging/numbers/crm/contacts/store';
import type { CrmBulkCall } from './bulk.types';
import { bulkResult, withOwned, withoutChat } from './crm-bulk.result';

/**
 * Bulk assign (docs/77-crm-contacts-plan «Owner»): the owner is conversations.assignee_id, so
 * every chat of each contact is set (crm_contacts_assign), never leads.assigned_to. Another
 * person or nobody: inbox.assign; yourself without inbox.assign: inbox.claim, and a contact a
 * colleague owns is skipped owned. A contact with no chat row is skipped no_chat.
 */
@Injectable()
export class CrmBulkAssignService {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly rule: CrmAssignRule,
    private readonly writes: CrmContactWritesRepo,
    private readonly parts: CrmContactPartsRepo,
  ) {}

  async assign({ body, user }: CrmBulkCall<CrmBulkAssign>): Promise<CrmBulkResult> {
    const viewer = this.access.viewer(user);
    const { onlyUnassigned } = await this.rule.check(user, body.profile_id);
    const split = withoutChat(await this.access.split(viewer, body.ids));
    const ids = split.seen.map((r) => r.contact_id);
    const to = body.profile_id;
    const changed = await this.writes.assign({ ids, to, by: viewer.id, onlyUnassigned });
    const kept = ids.filter((id) => !changed.has(id));
    const owned = onlyUnassigned
      ? await this.parts.ownedByOthers({ ids: kept, profile: viewer.id })
      : new Set<string>();
    return withOwned(bulkResult(split, changed, 'already'), owned);
  }
}
