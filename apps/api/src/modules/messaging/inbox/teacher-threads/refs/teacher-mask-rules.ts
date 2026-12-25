import { E164_RE, id } from '@ab/core';
import {
  isPhoneOnly,
  linkHoldsPhone,
  maskBody,
  maskPhones,
  PHONE_MASK,
} from '@/common/rules/phone-mask';
import type { MaskAt } from './teacher-refs.types';

/** What a teacher sees instead of a phone where the field must stay a string. */
export const NAME_MASK = PHONE_MASK;

/**
 * Words the family, staff or a provider wrote, and template values by position. A key that is
 * not listed is never read as text: ids, instants, cursors, hashes and signed links hold long digit
 * runs, and a mask would break them.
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

/** What names a row or a button inside a payload; with a phone in it, it is masked all the same. */
const PAYLOAD_IDS: ReadonlySet<string> = new Set(['id', 'payload']);
/** A sticker's hash, which the apps save it under. */
const PAYLOAD_HASH = 'sha256';

const readInPayload = (s: string, key: string): boolean =>
  key !== PAYLOAD_HASH && (!PAYLOAD_IDS.has(key) || linkHoldsPhone(s));

/** What stands behind a template's buttons and its file: tokens and links, read as a link is. */
const BUTTON_KEYS: ReadonlySet<string> = new Set(['button', 'buttons', 'payloads', 'url', 'path']);
/** An instant in seconds or milliseconds, as files and rooms are named by. */
const UNIX_TIME = /(?<![\d+])1[6-9]\d{8}(?:\d{3})?(?!\d)/gu;

const buttonHoldsPhone = (s: string, { key, inTemplate }: MaskAt): boolean =>
  inTemplate && BUTTON_KEYS.has(key) && linkHoldsPhone(s.replace(UNIX_TIME, 'at'));

interface StringRule {
  when: (s: string, at: MaskAt) => boolean;
  to: (s: string, at: MaskAt) => string | null;
}

/**
 * First match wins. A text comes before the ref: a text that is one number is not the name of a
 * chat, and a ref would tell which chat of the teacher's has that number. Nobody here chose the
 * keys of a payload, so there every key is a text.
 */
const STRING_RULES: readonly StringRule[] = [
  { when: (s) => s.startsWith('wamid.'), to: () => null },
  { when: (_s, { key }) => TEXT_KEYS.has(key), to: maskBody },
  { when: buttonHoldsPhone, to: maskBody },
  { when: (s, { key }) => NULLABLE_NAMES.has(key) && isPhoneOnly(s), to: () => null },
  { when: (_s, { key }) => key.endsWith('name'), to: maskPhones },
  { when: (s) => E164_RE.test(s), to: (s, { keys }) => keys.ref(s) },
  { when: isNumberOnly, to: () => NAME_MASK },
  { when: (s, { key, inPayload }) => inPayload && readInPayload(s, key), to: maskBody },
];

/** One string of a teacher's answer, by the key that holds it. */
export function maskString(s: string, at: MaskAt): string | null {
  const rule = STRING_RULES.find((r) => r.when(s, at));
  return rule ? rule.to(s, at) : s;
}
