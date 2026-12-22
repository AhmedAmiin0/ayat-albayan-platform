import { knownApiCode } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { z } from 'zod';

const C = t.crm.contacts.common.errors;
const P = t.crm.contacts.phone.errors;

const codeSchema = z.enum([
  'handle_taken',
  'tag_name_taken',
  'view_name_taken',
  'invalid_field_value',
  'file_too_large',
  'too_many_rows',
  'not_csv',
  'empty_file',
  'phone_taken',
  'field_name_taken',
  'choices_removed',
  'too_many_columns',
]);

/** THE phone map from a refused write's code to its words (review 3.2). */
const ERROR_TEXTS = z.record(codeSchema, z.string()).readonly().decode({
  handle_taken: C.handle_taken,
  tag_name_taken: C.tag_name_taken,
  view_name_taken: C.view_name_taken,
  invalid_field_value: C.invalid_field_value,
  file_too_large: C.file_too_large,
  too_many_rows: C.too_many_rows,
  not_csv: C.not_csv,
  empty_file: C.empty_file,
  phone_taken: P.phone_taken,
  field_name_taken: P.field_name_taken,
  choices_removed: P.choices_removed,
  too_many_columns: P.too_many_columns,
});

/** A refused write in clear words (its code or a validation issue); anything else is generic. */
export function contactErrorText(error: unknown): string {
  const code = codeSchema.safeParse(knownApiCode(error, ERROR_TEXTS));
  return code.success ? ERROR_TEXTS[code.data] : C.failed;
}

interface Attempt {
  isError: boolean;
  error: unknown;
  submittedAt: number;
}

const later = (a: Attempt | null, b: Attempt): Attempt =>
  a === null || b.submittedAt > a.submittedAt ? b : a;

/** The failure of the latest attempt only, in words: a new attempt clears the old error. */
export function lastWriteError(writes: readonly Attempt[]): string | null {
  const last = writes.reduce<Attempt | null>(later, null);
  return last?.isError ? contactErrorText(last.error) : null;
}
