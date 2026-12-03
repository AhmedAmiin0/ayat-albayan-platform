import { formErrorKeySchema, formIssueSchema, issueKey } from '@ab/client-core';
import { z } from 'zod';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { FormMessages } from './route-form.types';

const text = z.function({ input: [], output: z.string() });

// Thunks, so a text reads `t` when shown: the admins' overrides land in it after boot.
const KEY_TEXT = z
  .record(formErrorKeySchema, text)
  .readonly()
  .decode({
    required: () => t.common.required,
    invalidValue: () => t.common.invalidValue,
    invalidTime: () => t.common.invalidTime,
    invalidTimeZone: () => t.common.invalidTimeZone,
    endBeforeStart: () => t.common.endBeforeStart,
    phoneNotANumber: () => t.common.phoneErrors.not_a_number,
    phoneInvalidLength: () => t.common.phoneErrors.invalid_length,
    phoneMissingCountryCode: () => t.common.phoneErrors.missing_country_code,
    noAnswer: () => t.common.noAnswer,
    savedUnread: () => t.common.savedUnread,
    error: () => t.common.error,
  });

/** The text of the first issue: the form's own message for it, else the shared one. */
export function formErrorText(
  errors: readonly unknown[],
  messages?: FormMessages,
): string | undefined {
  const first: unknown = errors.flat()[0];
  if (first === undefined) return undefined;
  const parsed = formIssueSchema.safeParse(first);
  const own = parsed.success ? messages?.[parsed.data.message] : undefined;
  return own ?? KEY_TEXT[issueKey(first)]();
}
