import { CRM_BULK_MAX, type CrmContactRow } from '@ab/shared';

type Rows = readonly CrmContactRow[];

const has = (rows: Rows, row: CrmContactRow): boolean => rows.some((p) => p.id === row.id);

/** One row in or out; never past CRM_BULK_MAX, the most one bulk request takes. */
export const toggled = (now: Rows, row: CrmContactRow): Rows => {
  if (has(now, row)) return now.filter((p) => p.id !== row.id);
  return now.length < CRM_BULK_MAX ? [...now, row] : now;
};

export const allShownPicked = (now: Rows, shown: Rows): boolean =>
  shown.length > 0 && shown.every((row) => has(now, row));

/**
 * «Select shown» adds the rows on screen (up to the cap) or, when all are in, takes only those
 * out: picks made under another search or filter stay (review 3.6).
 */
export const shownToggled = (now: Rows, shown: Rows): Rows =>
  allShownPicked(now, shown)
    ? now.filter((p) => !has(shown, p))
    : [...now, ...shown.filter((row) => !has(now, row))].slice(0, CRM_BULK_MAX);

export const atCap = (now: Rows): boolean => now.length >= CRM_BULK_MAX;
