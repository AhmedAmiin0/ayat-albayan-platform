import { id } from '@ab/core';
import { z } from 'zod';

export const CRM_BULK_MAX = 100;
const ids = z.array(id()).min(1).max(CRM_BULK_MAX);

/** Why one id of a bulk or merge request was left alone; the rest go on. */
export const CRM_SKIP_REASONS = [
  'not_found',
  'no_chat',
  'already',
  'owned',
  'two_guardians',
  'two_teachers',
  'same',
] as const;
export const crmSkipReasonSchema = z.enum(CRM_SKIP_REASONS);
export type CrmSkipReason = z.infer<typeof crmSkipReasonSchema>;

/** Every bulk answer: each id is checked one by one, so nothing widens access. */
export const crmBulkResultSchema = z.object({
  done: z.array(id()),
  skipped: z.array(z.object({ id: id(), reason: crmSkipReasonSchema })),
});
export type CrmBulkResult = z.infer<typeof crmBulkResultSchema>;

/** POST /crm/contacts/bulk/tag and …/untag (contacts.edit). */
export const crmBulkTagSchema = z.object({ ids, tag_id: id() });
export type CrmBulkTag = z.infer<typeof crmBulkTagSchema>;

/**
 * POST /crm/contacts/bulk/assign: another person needs inbox.assign; yourself without it needs
 * inbox.claim and skips a contact a colleague owns (owned). null hands them back (inbox.assign).
 */
export const crmBulkAssignSchema = z.object({ ids, profile_id: id().nullable() });
export type CrmBulkAssign = z.infer<typeof crmBulkAssignSchema>;

/** POST /crm/contacts/bulk/list: every chat of each contact joins today's chat list. */
export const crmBulkListSchema = z.object({ ids, list_id: id() });
export type CrmBulkList = z.infer<typeof crmBulkListSchema>;

/** POST /crm/contacts/merge (contacts.merge): `kept_id` stays, `merged_id` goes into it. */
export const crmMergeSchema = z
  .object({ kept_id: id(), merged_id: id() })
  .refine((m) => m.kept_id !== m.merged_id, { message: 'same' });
export type CrmMerge = z.infer<typeof crmMergeSchema>;
