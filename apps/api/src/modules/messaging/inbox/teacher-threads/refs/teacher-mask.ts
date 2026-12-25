import { z } from 'zod';
import type { ThreadKeys } from '@/common/infra/crypto/thread-ref';
import { maskString } from './teacher-mask-rules';
import type { MaskAt } from './teacher-refs.types';

/** Keys whose value names the family's WhatsApp account: a wamid, a wa.me link, a raw id. */
const NULLED_KEYS: ReadonlySet<string> = new Set([
  'click_to_chat',
  'reply_to_wa_id',
  'wa_message_id',
]);

const PAYLOAD_KEY = 'interactive_payload';
const TEMPLATE_KEYS: ReadonlySet<string> = new Set(['template_params', 'template']);
const inside = (at: MaskAt, key: string): MaskAt => ({
  ...at,
  key,
  inPayload: at.inPayload || key === PAYLOAD_KEY,
  inTemplate: at.inTemplate || TEMPLATE_KEYS.has(key),
});

/** One kind of JSON value: its masked copy, or null when the value is not of that kind. */
type Walk = (value: unknown, at: MaskAt) => { value: unknown } | null;

const asText = z.string();
const asList = z.array(z.unknown());
const asFields = z.record(z.string(), z.unknown());

const WALKS: readonly Walk[] = [
  (v, at) => {
    const text = asText.safeParse(v);
    return text.success ? { value: maskString(text.data, at) } : null;
  },
  (v, at) => {
    const list = asList.safeParse(v);
    return list.success ? { value: list.data.map((item) => maskAt(item, at)) } : null;
  },
  (v, at) => {
    const fields = asFields.safeParse(v);
    if (!fields.success) return null;
    const entries = Object.entries(fields.data).map(([key, x]) => [
      key,
      maskAt(x, inside(at, key)),
    ]);
    return { value: Object.fromEntries(entries) };
  },
];

/** A key that names a WhatsApp account is null; anything else is walked by its kind. */
function maskAt(value: unknown, at: MaskAt): unknown {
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
 * number is null (or masked where a string is required). A number typed into a text, a template
 * value or its button, a file name, a longer name or any field of a received payload becomes the
 * mask: the family still gets the text as it was written, only what the teacher reads changes. A
 * Date or a number passes as is.
 */
export function maskForTeacher(body: unknown, keys: ThreadKeys): unknown {
  return maskAt(body, { key: '', inPayload: false, inTemplate: false, keys });
}
