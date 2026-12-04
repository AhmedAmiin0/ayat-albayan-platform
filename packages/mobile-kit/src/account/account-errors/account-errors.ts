import { accountErrorSchema, accountFieldSchema, type AccountError } from '@ab/shared';
import { z } from 'zod';
import { ApiError } from '../../lib/http/api';
import { t } from '../../lib/i18n/i18n';
import type { AccountField } from '@ab/shared';

export type AccountFieldErrors = Partial<Record<AccountField, string>>;

/** phoneE164's reasons: one Arabic sentence for all of them. */
const PHONE_REASONS: readonly string[] = [
  'empty',
  'not_a_number',
  'invalid_length',
  'missing_country_code',
];

/** The field each domain code of /me belongs to (R-ACC-02..05). */
export const CODE_FIELD: Record<AccountError, AccountField> = {
  wrong_password: 'current_password',
  password_required: 'current_password',
  password_too_short: 'new_password',
  password_too_long: 'new_password',
  password_same: 'new_password',
  phone_taken: 'phone_e164',
  email_taken: 'email',
  invalid_email: 'email',
  avatar_type: 'avatar',
  avatar_too_large: 'avatar',
  avatar_path: 'avatar',
  name_too_short: 'full_name',
  name_too_long: 'full_name',
};

/** An issue path's first segment, as an array item or before the first dot of a string. */
const pathHead = z
  .union([
    z.array(z.unknown()).transform((path) => path[0]),
    z.string().transform((path) => path.split('.')[0]),
  ])
  .catch(undefined);

/** A path naming no input of the form (or `confirm`, which /me never checks) reads as `form`. */
const issueField = pathHead.pipe(accountFieldSchema.exclude(['confirm']).catch('form'));

const issueSchema = z.object({ path: issueField, message: z.string().catch('') });

const failedBody = z.object({
  message: z.literal('validation_failed'),
  issues: z.array(issueSchema).min(1),
});
const codedBody = z.object({ code: accountErrorSchema });

type Issue = z.infer<typeof issueSchema>;

/** account.errors[code]; every phone reason reads as invalid_phone; an unknown code, generic. */
export function accountMessage(code: string): string {
  const errors = t.account.errors;
  if (PHONE_REASONS.includes(code)) return errors.invalid_phone;
  const known = accountErrorSchema.safeParse(code);
  return known.success ? errors[known.data] : errors.generic;
}

function fromIssues(issues: Issue[]): AccountFieldErrors {
  const out: AccountFieldErrors = {};
  for (const issue of issues) out[issue.path] ??= accountMessage(issue.message);
  return out;
}

function fallbackError(fallback: AccountField): AccountFieldErrors {
  const errors = t.account.errors;
  return { [fallback]: fallback === 'avatar' ? errors.avatar_path : errors.generic };
}

/**
 * A failed /me write as field-level messages: a domain `{code}` under its field, each
 * `validation_failed` issue under the field of its path, anything else (network, 5xx) under
 * `fallback`.
 */
export function accountErrors(error: unknown, fallback: AccountField = 'form'): AccountFieldErrors {
  const body = error instanceof ApiError ? error.body : null;
  const failed = failedBody.safeParse(body);
  if (failed.success) return fromIssues(failed.data.issues);
  const coded = codedBody.safeParse(body);
  return coded.success
    ? { [CODE_FIELD[coded.data.code]]: accountMessage(coded.data.code) }
    : fallbackError(fallback);
}
