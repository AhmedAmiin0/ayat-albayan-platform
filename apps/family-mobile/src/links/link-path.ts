import { claimedRows, linkHosts, linkRowOf, type LinkRow } from '@ab/shared';

const FAMILY = claimedRows('family');
const ROOT = '/link';
/** A claimed link with no id still opens its route, whose screen then calls it invalid. */
const NO_ID = '-';
const PATH = /^https:\/\/[^/?#]+(\/[^?#]*)?/;

const idAfter = (url: string, row: LinkRow): string =>
  (PATH.exec(url)?.[1] ?? '').slice(row.prefix.length).split('/')[0] || NO_ID;

/**
 * The app route a claimed family link opens (docs/72 Part 6), or null for any other link, which
 * the router then gets as it came. The host decides: app./join/<token> is the shared room page.
 */
export function appPathOf(url: string): string | null {
  const claimed = linkRowOf(url);
  const row = FAMILY.find((family) => family === claimed);
  return row ? `${ROOT}${row.prefix}${idAfter(url, row)}` : null;
}

/** The https link a link route (`/link/<prefix><id>`) came from, for the browser fallback. */
export function linkUrlOfPath(pathname: string): string {
  const path = pathname.slice(ROOT.length);
  const host = FAMILY.find((row) => path.startsWith(row.prefix))?.host ?? linkHosts[0];
  return `https://${host}${path}`;
}
