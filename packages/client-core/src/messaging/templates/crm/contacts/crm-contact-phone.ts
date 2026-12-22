import { formatPhone } from '@ab/core';

const HIDDEN = '•••';

/**
 * The Contacts board's list mask, «+966 55 ••• 4412»: the calling code, the first group and the
 * last four digits. A number without a known grouping keeps only its last four, so no list shows
 * a whole number.
 */
export function maskContactPhone(e164: string): string {
  const groups = formatPhone(e164).split(' ');
  const last = e164.slice(-4);
  return groups.length < 4 ? `${HIDDEN} ${last}` : [...groups.slice(0, 2), HIDDEN, last].join(' ');
}
