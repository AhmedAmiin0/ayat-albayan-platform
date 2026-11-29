import { z } from 'zod';
import { ApiError, t } from '@ab/web-kit';

/** `form` is the form-level alert. */
export type AccountField =
  | 'full_name'
  | 'phone_e164'
  | 'email'
  | 'current_password'
  | 'new_password'
  | 'confirm'
  | 'avatar'
  | 'form';
export type AccountErrors = Partial<Record<AccountField, string>>;

const MESSAGES: Record<string, string | undefined> = t.account.errors;

/** Which input a domain code belongs to (400/409 of /me, docs contract). */
const FIELD_OF: Record<string, AccountField | undefined> = {
  wrong_password: 'current_password',
  password_required: 'current_password',
  password_too_short: 'new_password',
  password_too_long: 'new_password',
  password_same: 'new_password',
  phone_taken: 'phone_e164',
  invalid_phone: 'phone_e164',
  email_taken: 'email',
  invalid_email: 'email',
  avatar_type: 'avatar',
  avatar_too_large: 'avatar',
  avatar_path: 'avatar',
  name_too_short: 'full_name',
  name_too_long: 'full_name',
};

/** All shared phone normaliser reasons read as one invalid-phone message. */
const PHONE_REASONS = new Set(['empty', 'not_a_number', 'invalid_length', 'missing_country_code']);

/** One code's message (a phone reason reads as invalid_phone); the generic one when unknown. */
export function accountMessage(code: string): string {
  return MESSAGES[PHONE_REASONS.has(code) ? 'invalid_phone' : code] ?? t.account.errors.generic;
}

/** A validation issue's path as dotted text; anything but a string or an array reads as none. */
const issuePath = z
  .union([z.array(z.unknown()).transform((path) => path.map(String).join('.')), z.string()])
  .catch('');

const issueSchema = z.object({ message: z.string(), path: issuePath });
type Issue = z.infer<typeof issueSchema>;

const validationBody = z.object({
  message: z.literal('validation_failed'),
  issues: z.array(z.unknown()),
});
const domainBody = z.object({ code: z.string().catch('') });

const FIELD_OF_PATH: Record<string, AccountField | undefined> = {
  full_name: 'full_name',
  phone_e164: 'phone_e164',
  email: 'email',
  current_password: 'current_password',
  new_password: 'new_password',
  mime: 'avatar',
  size: 'avatar',
  path: 'avatar',
};

const issueCode = (message: string): string =>
  PHONE_REASONS.has(message) ? 'invalid_phone' : message;

const fieldOfIssue = (code: string, path: string): AccountField =>
  FIELD_OF[code] ?? FIELD_OF_PATH[path] ?? 'form';

/** Each well-formed issue at its field, the first message winning; malformed ones are skipped. */
function fromIssues(issues: readonly unknown[]): AccountErrors {
  const parsed = issues.flatMap((issue): Issue[] => {
    const read = issueSchema.safeParse(issue);
    return read.success ? [read.data] : [];
  });
  const out: AccountErrors = {};
  for (const { message, path } of parsed) {
    const code = issueCode(message);
    out[fieldOfIssue(code, path)] ??= accountMessage(code);
  }
  return Object.keys(out).length > 0 ? out : { form: t.account.errors.generic };
}

const GENERIC: AccountErrors = { form: t.account.errors.generic };

/**
 * An API error of /me as field-level messages (R-ACC-01..05): a domain `{code}` goes to its input,
 * a 400 validation_failed maps each issue by its code, else by its path; anything else is `form`.
 */
export function accountErrors(error: unknown): AccountErrors {
  if (!(error instanceof ApiError)) return GENERIC;
  const validation = validationBody.safeParse(error.body);
  if (validation.success) return fromIssues(validation.data.issues);
  const domain = domainBody.safeParse(error.body);
  if (!domain.success) return GENERIC;
  const { code } = domain.data;
  return { [FIELD_OF[code] ?? 'form']: accountMessage(code) };
}
