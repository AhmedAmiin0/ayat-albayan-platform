import { E164_RE, id } from '@ab/core';
import type { ThreadKeys } from '@/common/infra/crypto/thread-ref';
import { isPhoneOnly, maskBody, maskPhones, PHONE_MASK } from '@/common/rules/phone-mask';

/** What a teacher sees instead of a phone where the field must stay a string. */
export const NAME_MASK = PHONE_MASK;

/**
 * Words the family, staff or a provider wrote, and template values by position. A key that is
 * not listed is never read as text: ids, instants, cursors, hashes, signed links and template
 * buttons hold long digit runs, and a mask would break them.
 */
const TEXT_KEYS: ReadonlySet<string> = new Set([
  ...['body', 'last_body', 'caption', 'text', 'footer', 'error_text', 'snippet'],
  ...['title', 'description', 'header', 'headline', 'address'],
  ...['1', '2', '3', '4', '5', '6', '7', '8', '9'],
]);

/** Nullable contact names: null lets the client show its kind label instead. */
const NULLABLE_NAMES: ReadonlySet<string> = new Set([
  ...['display_name', 'guardian_name', 'lead_name', 'sender_name', 'sent_by_teacher_name'],
  ...['verified_name', 'contact_name', 'crm_name', 'by_name'],
]);

const rowId = id();
/** Digits and dashes only: a phone, unless it is a uuid, which names a row and must stay whole. */
const isNumberOnly = (s: string): boolean => isPhoneOnly(s) && !rowId.safeParse(s).success;

interface StringRule {
  when: (s: string, key: string) => boolean;
  to: (s: string, keys: ThreadKeys) => string | null;
}

/**
 * First match wins. A text comes before the ref: a text that is one number is not the name of a
 * chat, and a ref would tell which chat of the teacher's has that number.
 */
const STRING_RULES: readonly StringRule[] = [
  { when: (s) => s.startsWith('wamid.'), to: () => null },
  { when: (_s, key) => TEXT_KEYS.has(key), to: maskBody },
  { when: (s, key) => NULLABLE_NAMES.has(key) && isPhoneOnly(s), to: () => null },
  { when: (_s, key) => key.endsWith('name'), to: maskPhones },
  { when: (s) => E164_RE.test(s), to: (s, keys) => keys.ref(s) },
  { when: isNumberOnly, to: () => NAME_MASK },
];

/** One string of a teacher's answer, by the key that holds it. */
export function maskString(s: string, key: string, keys: ThreadKeys): string | null {
  const rule = STRING_RULES.find((r) => r.when(s, key));
  return rule ? rule.to(s, keys) : s;
}
