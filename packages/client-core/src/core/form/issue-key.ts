import { z } from 'zod';
import {
  formErrorKeySchema,
  formIssueSchema,
  type FormErrorKey,
  type FormIssue,
} from './form.schemas';

const MESSAGE_KEYS = z.record(z.string(), formErrorKeySchema).readonly().decode({
  invalid_time: 'invalidTime',
  invalid_time_zone: 'invalidTimeZone',
  end_before_start: 'endBeforeStart',
  empty: 'phoneInvalidLength',
  not_a_number: 'phoneNotANumber',
  invalid_length: 'phoneInvalidLength',
  missing_country_code: 'phoneMissingCountryCode',
  bad_response: 'savedUnread',
  no_answer: 'noAnswer',
  error: 'error',
});

const ZOD_CODE_KEYS = z.record(z.string(), formErrorKeySchema).readonly().decode({
  invalid_type: 'required',
});

/** A string shorter than 1 is a blank field, whichever side found it. */
const blankStringSchema = z.object({
  code: z.literal('too_small'),
  origin: z.literal('string'),
  minimum: z.number().max(1),
});
const isBlankString = (issue: FormIssue) => blankStringSchema.safeParse(issue).success;

function codeKey(issue: FormIssue): FormErrorKey {
  if (isBlankString(issue)) return 'required';
  return issue.code === undefined ? 'error' : (ZOD_CODE_KEYS[issue.code] ?? 'invalidValue');
}

/** The shared text an issue reads as when the form's own messages have none for it. */
export function issueKey(issue: unknown): FormErrorKey {
  const parsed = formIssueSchema.safeParse(issue);
  if (!parsed.success) return 'error';
  return MESSAGE_KEYS[parsed.data.message] ?? codeKey(parsed.data);
}
