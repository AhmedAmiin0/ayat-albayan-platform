import type { EarlierPayment, EarlierTexts } from './booked-amount.types';

/**
 * What a form says when its press was answered with an earlier payment. The rest is named once it
 * was read after that answer: before, a sum of the form's own could be wrong.
 */
export function earlierWords(texts: EarlierTexts, { amount, rest, same }: EarlierPayment): string {
  const [unread, read] = same
    ? [texts.bookedSame, texts.bookedSameRest]
    : [texts.bookedEarlier, texts.bookedEarlierRest];
  const line = rest === undefined ? unread : read;
  return line.replace('{amount}', amount).replace('{rest}', rest ?? '');
}
