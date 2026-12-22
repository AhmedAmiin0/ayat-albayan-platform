import { crmSkipReasonSchema, type CrmBulkResult, type CrmMerge } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { CrmContactsAccess } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmContactWritesRepo } from '@/modules/messaging/numbers/crm/contacts/store';

const MERGED = 'merged';
/** crm_contacts_merge's refusals are skip reasons; anything else reads as not_found. */
const refusalOf = crmSkipReasonSchema.catch('not_found');

/**
 * POST /crm/contacts/merge (contacts.merge, docs/77-crm-contacts-plan «Merging»): both ids must
 * be visible (one crm_contacts_visible call), else each unseen one is skipped not_found and
 * nothing moves. crm_contacts_merge refuses two guardians or two teachers, locks both rows and
 * writes contact_merges in one transaction; it never writes a lead, guardian or teacher.
 */
@Injectable()
export class CrmMergeService {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly writes: CrmContactWritesRepo,
  ) {}

  async merge(body: CrmMerge, user: AuthUser): Promise<CrmBulkResult> {
    const viewer = this.access.viewer(user);
    const split = await this.access.split(viewer, [body.kept_id, body.merged_id]);
    if (split.skipped.length > 0) return { done: [], skipped: split.skipped };
    const answer = await this.writes.merge({
      kept: body.kept_id,
      merged: body.merged_id,
      by: viewer.id,
    });
    if (answer === MERGED) return { done: [body.merged_id], skipped: [] };
    return { done: [], skipped: [{ id: body.merged_id, reason: refusalOf.parse(answer) }] };
  }
}
