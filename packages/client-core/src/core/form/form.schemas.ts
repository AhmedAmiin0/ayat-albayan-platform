import { z } from 'zod';

/** The texts a form issue can read as; each kit maps them to `t.common.*` at call time. */
const FORM_ERROR_KEYS = [
  'required',
  'invalidValue',
  'invalidTime',
  'invalidTimeZone',
  'endBeforeStart',
  'phoneNotANumber',
  'phoneInvalidLength',
  'phoneMissingCountryCode',
  'noAnswer',
  'savedUnread',
  'error',
] as const;
export const formErrorKeySchema = z.enum(FORM_ERROR_KEYS);
export type FormErrorKey = z.infer<typeof formErrorKeySchema>;

/** One issue as a form holds it: a client zod issue or a server one, read the same way. */
export const formIssueSchema = z.looseObject({
  message: z.string(),
  code: z.string().optional(),
  origin: z.string().optional(),
  minimum: z.unknown().optional(),
});
export type FormIssue = z.infer<typeof formIssueSchema>;

/** The shared texts a form issue reads (`t.common`), handed in by each kit when it shows one. */
export const commonFormTextsSchema = z.object({
  required: z.string(),
  invalidValue: z.string(),
  invalidTime: z.string(),
  invalidTimeZone: z.string(),
  endBeforeStart: z.string(),
  noAnswer: z.string(),
  savedUnread: z.string(),
  error: z.string(),
  phoneErrors: z.object({
    not_a_number: z.string(),
    invalid_length: z.string(),
    missing_country_code: z.string(),
  }),
});
export type CommonFormTexts = z.infer<typeof commonFormTextsSchema>;
