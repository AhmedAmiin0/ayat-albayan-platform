import { E164_RE } from '@ab/core';
import { z } from 'zod';
import type { ThreadKeys } from '@/common/infra/crypto/thread-ref';

/** What a teacher sees instead of a contact name that is only a phone number. */
export const NAME_MASK = '•••';

/** Keys whose value names the family's WhatsApp account: a wamid, a wa.me link, a raw id. */
const NULLED_KEYS: ReadonlySet<string> = new Set([
  'click_to_chat',
  'reply_to_wa_id',
  'wa_message_id',
]);

const DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9]/g;
const PHONE_CHARS = /^\+?[0-9\u0660-\u0669\u06F0-\u06F9\s().-]+$/;
/** A bare WhatsApp id (Meta's wa_id, `from`): the phone without its plus. */
const BARE_DIGITS = /^\d{7,15}$/;

const phoneLike = (s: string): boolean => PHONE_CHARS.test(s) && (s.match(DIGIT)?.length ?? 0) >= 7;

interface StringRule {
  when: (s: string, key: string) => boolean;
  to: (s: string, keys: ThreadKeys) => string | null;
}

/** First match wins: a name keeps no digits, a phone becomes its ref, a bare id is masked. */
const STRING_RULES: readonly StringRule[] = [
  { when: (s) => s.startsWith('wamid.'), to: () => null },
  { when: (s, key) => key.endsWith('name') && phoneLike(s), to: () => NAME_MASK },
  { when: (s) => E164_RE.test(s), to: (s, keys) => keys.ref(s) },
  { when: (s) => BARE_DIGITS.test(s), to: () => NAME_MASK },
];

function maskString(s: string, key: string, keys: ThreadKeys): string | null {
  const rule = STRING_RULES.find((r) => r.when(s, key));
  return rule ? rule.to(s, keys) : s;
}

interface At {
  key: string;
  keys: ThreadKeys;
}

/** One kind of JSON value: its masked copy, or null when the value is not of that kind. */
type Walk = (value: unknown, at: At) => { value: unknown } | null;

const asText = z.string();
const asList = z.array(z.unknown());
const asFields = z.record(z.string(), z.unknown());

const WALKS: readonly Walk[] = [
  (v, at) => {
    const text = asText.safeParse(v);
    return text.success ? { value: maskString(text.data, at.key, at.keys) } : null;
  },
  (v, at) => {
    const list = asList.safeParse(v);
    return list.success ? { value: list.data.map((item) => maskAt(item, at)) } : null;
  },
  (v, at) => {
    const fields = asFields.safeParse(v);
    if (!fields.success) return null;
    const entries = Object.entries(fields.data).map(([key, x]) => [key, maskAt(x, { ...at, key })]);
    return { value: Object.fromEntries(entries) };
  },
];

/** A key that names a WhatsApp account is null; anything else is walked by its kind. */
function maskAt(value: unknown, at: At): unknown {
  if (NULLED_KEYS.has(at.key)) return null;
  for (const walk of WALKS) {
    const out = walk(value, at);
    if (out) return out.value;
  }
  return value;
}

/**
 * A teacher's answer from the inbox (docs/71 Part 2, R-TCH-03): every E.164 value becomes the
 * chat's thread ref, wamids and wa.me links become null, and a contact name that is only a phone
 * number is masked. Message text stays as the family wrote it; a Date or a number passes as is.
 */
export function maskForTeacher(body: unknown, keys: ThreadKeys): unknown {
  return maskAt(body, { key: '', keys });
}
