import { hasPhrase, words } from './reply-words';

// Written already normalised (normalizeArabic: letter variants folded).
const PAID = [
  'حولت',
  'حولنا',
  'تم التحويل',
  'تم الدفع',
  'تم السداد',
  'دفعت',
  'دفعنا',
  'سددت',
  'سددنا',
  'ايصال',
  'الايصال',
];
const NO = [
  'لا شكرا',
  'لا نريد',
  'لا نرغب',
  'لا اريد',
  'لا ارغب',
  'لن نكمل',
  'لن نجدد',
  'لن اكمل',
  'لن اجدد',
  'سنتوقف',
  'مش هنكمل',
  'مش هنجدد',
];
/** On its own it refuses; before other words it may well open a yes («no problem»). */
const NO_ALONE = 'لا';

/**
 * What a family's text says to a renewal message: it does not want to renew, or it has paid.
 * Anything else is null. A payment beats a no, because a person must look at it.
 */
export function renewalAnswer(text: string): 'no' | 'paid' | null {
  const tokens = words(text);
  const says = (phrases: readonly string[]) => phrases.some((p) => hasPhrase(tokens, p));
  if (says(PAID)) return 'paid';
  return tokens.join(' ') === NO_ALONE || says(NO) ? 'no' : null;
}
