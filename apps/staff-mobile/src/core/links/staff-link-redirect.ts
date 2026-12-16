import { linkRowOf, type LinkRow } from '@ab/shared';
import { TEACHER_JOIN_LINK, TEACHER_REPORT_LINK } from './staff-links';

/** Each claimed staff row and the in-app route its last segment is handed to (app/link/). */
export const IN_APP_ROUTES: Readonly<Record<string, string>> = {
  [TEACHER_REPORT_LINK]: '/link/teacher-report/',
  [TEACHER_JOIN_LINK]: '/link/join/',
};

const PATH = /^https:\/\/[^/?#@]+([^?#]*)/;

const routeOf = (row: LinkRow | null): string | undefined =>
  row?.app === 'staff' && row.claimed ? IN_APP_ROUTES[`${row.host}${row.prefix}`] : undefined;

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
  const route = routeOf(row);
  return route && row ? `${route}${segmentOf(url, row)}` : url;
}
