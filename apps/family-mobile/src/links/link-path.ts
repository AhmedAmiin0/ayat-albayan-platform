import { claimedRows, linkHosts, linkRowOf, type LinkRow } from '@ab/shared';

const FAMILY = claimedRows('family');
const ROOT = '/link';
/** A claimed link with no usable id still opens its route, whose screen then calls it invalid. */
export const NO_ID = '-';
const NO_REAL_ID = new Set(['', NO_ID]);
const PATH = /^https:\/\/[^/?#]+(\/[^?#]*)?/;

/** The segment as plain text; malformed escapes leave no id. */
function decoded(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return '';
  }
}

const segmentAfter = (url: string, row: LinkRow): string =>
  (PATH.exec(url)?.[1] ?? '').slice(row.prefix.length).split('/')[0] ?? '';

const idAfter = (url: string, row: LinkRow): string =>
  encodeURIComponent(decoded(segmentAfter(url, row))) || NO_ID;

/**
 * The app route a claimed family link opens (docs/72 Part 6), or null for any other link, which
 * the router then gets as it came. The host decides: app./join/<token> is the shared room page.
 */
export function appPathOf(url: string): string | null {
  const claimed = linkRowOf(url);
  const row = FAMILY.find((family) => family === claimed);
  return row ? `${ROOT}${row.prefix}${idAfter(url, row)}` : null;
}

/** With no real id the browser gets the host's root page, never a placeholder link. */
const browserPath = (row: LinkRow | undefined, id: string): string =>
  row && !NO_REAL_ID.has(id) ? `${row.prefix}${encodeURIComponent(id)}` : '/';

/**
 * The https link a link route (`/link/<prefix><id>`) came from, for the browser fallback; `id` is
 * the route's param, already decoded by the router.
 */
export function linkUrlOf(pathname: string, id: string): string {
  const path = pathname.slice(ROOT.length);
  const row = FAMILY.find((family) => path.startsWith(family.prefix));
  return `https://${row?.host ?? linkHosts[0]}${browserPath(row, id)}`;
}
