import { z } from 'zod';
import { LINK_AUDIENCES } from './link-audiences';
import type { LinkApp, LinkRow } from './link-audiences.schemas';

const HTTPS = /^https:\/\/([^/?#@]+)(\/[^?#]*)?/;
const urlParts = z.string().transform((url) => HTTPS.exec(url.trim()));

const keyOf = (row: LinkRow): string => `${row.host}${row.prefix}`;

const longestFirst = (a: LinkRow, b: LinkRow): number => b.prefix.length - a.prefix.length;

/** The table row a sent link belongs to; null when no row covers it. */
export function linkRowOf(url: string, rows: readonly LinkRow[] = LINK_AUDIENCES): LinkRow | null {
  const [, host, path = '/'] = urlParts.parse(url) ?? [];
  const covers = (row: LinkRow): boolean => host === row.host && path.startsWith(row.prefix);
  return rows.filter(covers).slice().sort(longestFirst)[0] ?? null;
}

/** The rows an app opens in place of the browser, in table order. */
export const claimedRows = (app: LinkApp, rows: readonly LinkRow[] = LINK_AUDIENCES): LinkRow[] =>
  rows.filter((row) => row.claimed && row.app === app);

const overlaps = (a: LinkRow, b: LinkRow): boolean =>
  a.host === b.host && (a.prefix.startsWith(b.prefix) || b.prefix.startsWith(a.prefix));

/**
 * host + prefix of every claimed row that another row on the same host also covers: a second app
 * or a browser-only link would make Android's choice ambiguous.
 */
export function doubleClaims(rows: readonly LinkRow[]): string[] {
  const clashes = (row: LinkRow, i: number): boolean =>
    row.claimed && rows.some((other, j) => j !== i && overlaps(row, other));
  return [...new Set(rows.filter(clashes).map(keyOf))];
}
