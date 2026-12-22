import { id } from '@ab/core';
import { z } from 'zod';

/** Why a cell is no phone the import may use; an ambiguous or damaged one is never guessed. */
export const CRM_IMPORT_PHONE_FAILURES = ['empty', 'invalid', 'ambiguous', 'damaged'] as const;
export const crmImportPhoneFailureSchema = z.enum(CRM_IMPORT_PHONE_FAILURES);
export type CrmImportPhoneFailure = z.infer<typeof crmImportPhoneFailureSchema>;

/** Why a data row is held back and listed in the invalid-rows download (docs/77 «Import»). */
export const CRM_IMPORT_INVALID_REASONS = [
  'no_phone_or_handle',
  'invalid_phone',
  'ambiguous_phone',
  'damaged_phone',
  'invalid_field',
  'name_too_long',
  'tag_too_long',
  'note_too_long',
  'value_too_long',
] as const;
export const crmImportInvalidReasonSchema = z.enum(CRM_IMPORT_INVALID_REASONS);
export type CrmImportInvalidReason = z.infer<typeof crmImportInvalidReasonSchema>;

/**
 * Why a run skipped a row that the invalid-rows download lists too: one of the academy's own
 * numbers, refused for every importer (crm_contacts_import_apply).
 */
export const CRM_IMPORT_LISTED_SKIPS = ['academy_number'] as const;
export const crmImportListedSkipSchema = z.enum(CRM_IMPORT_LISTED_SKIPS);
export type CrmImportListedSkip = z.infer<typeof crmImportListedSkipSchema>;

/**
 * What the platform holds for one key of a draft (crm_contacts_import_match): the contact (null
 * for a teacher's or the academy's number no contact holds yet), whether it has a WhatsApp
 * number, whether the importer may not touch it (a teacher-only person and an importer who is
 * not the admin), whether the number is one of the academy's own (refused for everyone), and
 * whether any of the contact's chats has an owner.
 */
export const crmImportMatchSchema = z.object({
  key: z.string(),
  contact_id: id().nullable(),
  has_phone: z.boolean(),
  refused: z.boolean(),
  own_number: z.boolean(),
  has_owner: z.boolean(),
});
export type CrmImportMatchRow = z.infer<typeof crmImportMatchSchema>;
export type CrmImportMatch = Omit<CrmImportMatchRow, 'key'>;

/** What the run does with a draft: a new contact, an existing one, left by the rule, refused. */
export const CRM_IMPORT_FATES = ['created', 'existing', 'skipped', 'refused'] as const;
export const crmImportFateSchema = z.enum(CRM_IMPORT_FATES);
export type CrmImportFate = z.infer<typeof crmImportFateSchema>;
