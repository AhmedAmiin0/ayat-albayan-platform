import { searchFold } from '@ab/shared';

const NUMBER = /\p{Nd}+(?:[.,٬٫]\p{Nd}+)*/gu;

/** Words that promise or price something; each must appear in a used text as it stands. */
const CLAIM_WORDS = [
  ...['نضمن', 'مضمون', 'ضمان', 'نعدك', 'خصم', 'مجان', 'استرداد', 'استرجاع'],
  ...['guarantee', 'promise', 'discount', 'free', 'refund'],
  ...['ريال', 'دولار', 'جنيه', 'درهم', 'دينار', 'يورو', 'sar', 'usd', '$', '€', '£'],
];

/**
 * True when a draft names a number, a price word or a promise that none of its used texts holds
 * word for word (after the Arabic fold, so Arabic-Indic and Latin digits are one number): such a
 * draft is dropped.
 */
export function unbackedClaim(draft: string, usedTexts: readonly string[]): boolean {
  const text = searchFold(draft);
  const known = searchFold(usedTexts.join('\n'));
  const knownNumbers = new Set(known.match(NUMBER) ?? []);
  const numbers = text.match(NUMBER) ?? [];
  const words = CLAIM_WORDS.filter((w) => text.includes(w));
  return numbers.some((n) => !knownNumbers.has(n)) || words.some((w) => !known.includes(w));
}
