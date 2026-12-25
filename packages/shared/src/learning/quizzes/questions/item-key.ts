import { seenText } from '../primitives';
import type { Spelling } from './item-key.types';
import type { QuestionPart } from './question-parts.schemas';

/** Field by field: a stored document may come back with its fields in another order. */
const SPELLED: { [T in QuestionPart['t']]: Spelling<T> } = {
  text: ({ text }) => seenText(text),
  ayah: ({ ayah, from, to }) => [ayah, from, to].join(':'),
  image: ({ media }) => media,
  sound: ({ media }) => media,
};

const FNV_START = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/**
 * Names an item by what it holds. A child's answer keeps these names and not the places on her
 * screen, so it tells nothing about the right order and still counts after a correction.
 */
export function itemKey(part: QuestionPart): string {
  const spell = SPELLED[part.t] as Spelling<QuestionPart['t']>;
  const hash = Array.from(`${part.t}|${spell(part)}`).reduce(
    (known, sign) => Math.imul(known ^ (sign.codePointAt(0) ?? 0), FNV_PRIME),
    FNV_START,
  );
  return (hash >>> 0).toString(36);
}
