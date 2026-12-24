import { CRM_BULK_MAX, type CrmContactRow } from '@ab/shared';

const has = (picked: readonly CrmContactRow[], row: CrmContactRow): boolean =>
  picked.some((p) => p.id === row.id);

/** At most CRM_BULK_MAX picks: one more past it is not added. */
export const atMax = (picked: readonly CrmContactRow[]): boolean => picked.length >= CRM_BULK_MAX;

/** Picks or unpicks one row; picks from other pages and searches stay. */
export const togglePicked = (picked: readonly CrmContactRow[], row: CrmContactRow) => {
  if (has(picked, row)) return picked.filter((p) => p.id !== row.id);
  return atMax(picked) ? picked : [...picked, row];
};

export const allPicked = (picked: readonly CrmContactRow[], rows: readonly CrmContactRow[]) =>
  rows.length > 0 && rows.every((r) => has(picked, r));

/** «Select all» adds or removes only the rows on screen, up to CRM_BULK_MAX. */
export function toggleShown(picked: readonly CrmContactRow[], rows: readonly CrmContactRow[]) {
  if (allPicked(picked, rows)) return picked.filter((p) => !has(rows, p));
  const added = rows.filter((r) => !has(picked, r));
  return [...picked, ...added].slice(0, Math.max(CRM_BULK_MAX, picked.length));
}
