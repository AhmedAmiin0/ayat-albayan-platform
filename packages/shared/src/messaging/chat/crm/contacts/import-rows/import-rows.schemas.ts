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
] as const;
export const crmImportInvalidReasonSchema = z.enum(CRM_IMPORT_INVALID_REASONS);
export type CrmImportInvalidReason = z.infer<typeof crmImportInvalidReasonSchema>;
