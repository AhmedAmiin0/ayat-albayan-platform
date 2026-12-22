import { apiErrorCode } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { z } from 'zod';

const E = t.crm.contacts.common.errors;

const knownCode = z.enum([
  'handle_taken',
  'phone_taken',
  'tag_name_taken',
  'view_name_taken',
  'field_name_taken',
  'invalid_field_value',
  'choices_removed',
  'file_too_large',
  'too_many_rows',
  'too_many_columns',
  'not_csv',
  'empty_file',
  'unreadable',
]);

/** THE web map from a contacts code to its words (review 3.2); any other code is the failure. */
export function contactCodeText(code: string | null): string {
  const known = knownCode.safeParse(code);
  return known.success ? E[known.data] : E.failed;
}

/** A refused or failed contacts write in words; null while there is no error. */
export function contactErrorText(error: unknown): string | null {
  if (error === null || error === undefined) return null;
  return contactCodeText(apiErrorCode(error));
}
