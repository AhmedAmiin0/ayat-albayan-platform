import { z } from 'zod';
import { commonFormTextsSchema, formErrorKeySchema, formIssueSchema } from './form.schemas';
import type { CommonFormTexts } from './form.schemas';
import type { FormMessages } from './form.types';
import { issueKey } from './issue-key';

const reader = z.function({ input: [commonFormTextsSchema], output: z.string() });

const KEY_TEXT = z
  .record(formErrorKeySchema, reader)
  .readonly()
  .decode({
    required: (c) => c.required,
    invalidValue: (c) => c.invalidValue,
    invalidTime: (c) => c.invalidTime,
    invalidTimeZone: (c) => c.invalidTimeZone,
    endBeforeStart: (c) => c.endBeforeStart,
    phoneNotANumber: (c) => c.phoneErrors.not_a_number,
    phoneInvalidLength: (c) => c.phoneErrors.invalid_length,
    phoneMissingCountryCode: (c) => c.phoneErrors.missing_country_code,
    noAnswer: (c) => c.noAnswer,
    savedUnread: (c) => c.savedUnread,
    error: (c) => c.error,
  });

/**
 * The text of the first issue: the form's own message for it, else the shared one of its kind.
 * `common` is read when shown, so the admins' text overrides loaded after boot apply.
 */
export function issueText(
  errors: readonly unknown[],
  common: CommonFormTexts,
  messages?: FormMessages,
): string | undefined {
  const first: unknown = errors.flat()[0];
  if (first === undefined) return undefined;
  const parsed = formIssueSchema.safeParse(first);
  const own = parsed.success ? messages?.[parsed.data.message] : undefined;
  return own ?? KEY_TEXT[issueKey(first)](common);
}
