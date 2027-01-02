import { normalizeArabic } from '@ab/core';

/** A request to stop, written already normalised (letter variants folded, Latin lowercased). */
export const STOP_PHRASES: readonly string[] = [
  'وقف',
  'ايقاف',
  'وقف الرسايل',
  'وقف الرسائل',
  'الغاء الاشتراك',
  'stop',
  'unsubscribe',
];

/**
 * Pieces of every STOP phrase as people type it, for a database filter, which sees the text before
 * it is normalised. Wider than the phrases: what it finds is still read by quickReplyIntent.
 */
export const STOP_FRAGMENTS: readonly string[] = [
  'وقف',
  'وقّف',
  'يقاف',
  'لغاء الا',
  'لغاء الإ',
  'stop',
  'unsubscribe',
];

/** The normalised words of a text, without marks and emoji. */
export function words(text: string): string[] {
  return normalizeArabic(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/** True when `phrase`'s words appear consecutively in `tokens`. */
export function hasPhrase(tokens: readonly string[], phrase: string): boolean {
  const p = phrase.split(' ');
  return tokens.some((_, i) => p.every((w, j) => tokens[i + j] === w));
}
