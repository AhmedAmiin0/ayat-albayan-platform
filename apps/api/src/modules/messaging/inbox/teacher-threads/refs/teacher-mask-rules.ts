import { E164_RE } from '@ab/core';
import type { ThreadKeys } from '@/common/infra/crypto/thread-ref';

/** What a teacher sees instead of a phone where the field must stay a string. */
export const NAME_MASK = '•••';

const DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9]/g;
const PHONE_CHARS = /^\+?[0-9\u0660-\u0669\u06F0-\u06F9\s().-]+$/;
/** A bare WhatsApp id (Meta's wa_id, `from`): the phone without its plus. */
const BARE_DIGITS = /^\d{7,15}$/;
/** 7+ digits, spaces or dashes between them: a phone inside a provider's error text. */
const DIGIT_RUN = /\+?\p{Nd}(?:[\s-]*\p{Nd}){6,}/gu;

/** Message text and template variables: what the family or staff wrote, never rewritten. */
const TEXT_KEYS: ReadonlySet<string> = new Set([
  ...['body', 'last_body', 'caption', 'text', 'footer'],
  ...['1', '2', '3', '4', '5', '6', '7', '8', '9'],
]);

/** Nullable contact names: null lets the client show its kind label instead. */
const NULLABLE_NAMES: ReadonlySet<string> = new Set([
  ...['display_name', 'guardian_name', 'lead_name', 'sender_name', 'sent_by_teacher_name'],
  ...['verified_name', 'contact_name', 'crm_name', 'by_name'],
]);

/** Text a teacher reads beside the chat (an error, a list preview) with every phone masked. */
export const maskDigitRuns = (s: string): string => s.replace(DIGIT_RUN, NAME_MASK);

const phoneLike = (s: string): boolean => PHONE_CHARS.test(s) && (s.match(DIGIT)?.length ?? 0) >= 7;

interface StringRule {
  when: (s: string, key: string) => boolean;
  to: (s: string, keys: ThreadKeys) => string | null;
}

const keep = (s: string): string => s;

/** First match wins: text stays, a name loses its digits, a phone is its ref, an id is masked. */
const STRING_RULES: readonly StringRule[] = [
  { when: (s) => s.startsWith('wamid.'), to: () => null },
  { when: (_s, key) => key === 'error_text', to: maskDigitRuns },
  { when: (_s, key) => TEXT_KEYS.has(key), to: keep },
  { when: (s, key) => NULLABLE_NAMES.has(key) && phoneLike(s), to: () => null },
  { when: (s, key) => key.endsWith('name') && phoneLike(s), to: () => NAME_MASK },
  { when: (s) => E164_RE.test(s), to: (s, keys) => keys.ref(s) },
  { when: (s) => BARE_DIGITS.test(s), to: () => NAME_MASK },
];

/** One string of a teacher's answer, by the key that holds it. */
export function maskString(s: string, key: string, keys: ThreadKeys): string | null {
  const rule = STRING_RULES.find((r) => r.when(s, key));
  return rule ? rule.to(s, keys) : s;
}
