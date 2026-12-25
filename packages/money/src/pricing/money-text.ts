import { round2 } from '@ab/core';

// A no-break space, so a wrapping screen or WhatsApp never leaves the sign alone on the next line.
const NO_BREAK_SPACE = '\u00A0';

const THOUSANDS = /\B(?=(\d{3})+(?!\d))/g;

/**
 * 1061 → "1,061", like the site's en-US formatter; no Intl so it also runs on Hermes. Rounded to
 * 2 decimals first, and only the whole part is grouped, so a float sum never shows its drift.
 */
export function formatAmount(n: number): string {
  const [whole = '', fraction] = String(round2(n)).split('.');
  const grouped = whole.replace(THOUSANDS, ',');
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}

/** An amount already written out (isolated, signed), then its currency sign on the same line. */
export function withSign(amount: string, sign: string): string {
  return `${amount}${NO_BREAK_SPACE}${sign}`;
}

/** 1061 and "SR" → "1,061 SR", the amount and the sign kept together. */
export function amountWithSign(n: number, sign: string): string {
  return withSign(formatAmount(n), sign);
}
