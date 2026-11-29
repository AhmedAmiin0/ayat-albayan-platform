// A no-break space, so a wrapping screen or WhatsApp never leaves the sign alone on the next line.
const NO_BREAK_SPACE = '\u00A0';

/** 1061 → "1,061", like the site's en-US formatter; no Intl so it also runs on Hermes. */
export function formatAmount(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** An amount already written out (isolated, signed), then its currency sign on the same line. */
export function withSign(amount: string, sign: string): string {
  return `${amount}${NO_BREAK_SPACE}${sign}`;
}

/** 1061 and "SR" → "1,061 SR", the amount and the sign kept together. */
export function amountWithSign(n: number, sign: string): string {
  return withSign(formatAmount(n), sign);
}
