import { leadStatusStyle, type StatusStyle } from '@ab/money';
import { t } from '@ab/mobile-kit';

// A lead's status / source as the inbox lists show them. The API can send a value this build has
// no word or shape for yet (a newer DB enum): it shows raw and neutral instead of crashing the row.

const NEUTRAL: StatusStyle = { tone: 'neutral', glyph: 'hollow' };

/** Spread into <StatusChip>: the status's nuqta shape + its ar.json word. */
export function leadStatusChip(status: string): StatusStyle & { label: string } {
  const style = (leadStatusStyle as Record<string, StatusStyle | undefined>)[status] ?? NEUTRAL;
  const word = (t.enums.leadStatus as Record<string, string | undefined>)[status];
  return { ...style, label: word ?? status };
}

/** Falls back to the raw value. */
export const leadSourceWord = (source: string): string =>
  (t.enums.leadSource as Record<string, string | undefined>)[source] ?? source;

/** After «assign all»: how many leads moved, or why none did. */
export function assignAllResult(assigned: number, owners: number): string {
  if (assigned > 0) return t.sales.assign.assignedN.replace('{n}', String(assigned));
  return owners === 0 ? t.mobileLeads.assignNoOwners : t.mobileLeads.assignAllNone;
}
