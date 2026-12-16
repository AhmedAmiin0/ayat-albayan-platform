import { linkRowOf, type LinkRow } from '@ab/shared';
import { routeOfRow } from './staff-links';

const PATH = /^https:\/\/[^/?#@]+([^?#]*)/;

// The rest is one encoded segment, so a malformed rest still reaches the route and its invalid-link
// screen; an empty one becomes «-», which no lesson id or token can be.
const segmentOf = (url: string, row: LinkRow): string =>
  encodeURIComponent((PATH.exec(url.trim())?.[1] ?? '').slice(row.prefix.length)) || '-';

/**
 * docs/72 Part 6: an Android App Link this app claims becomes its in-app route; every other URL
 * (another audience's link, an app path, the Stripe return) is left as it came.
 */
export function staffLinkRedirect(url: string): string {
  const row = linkRowOf(url);
  const route = row ? routeOfRow(row) : undefined;
  return route && row ? `${route}${segmentOf(url, row)}` : url;
}
