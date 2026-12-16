import { claimedRows, linkRowSchema, type LinkRow } from '@ab/shared';
import { z } from 'zod';
import { staffLinkKind, type StaffLinkKind } from './staff-links.schemas';

const ROOT = '/link';

/** The app route (app/link/…) each staff link opens; the link's last segment is its param. */
export const IN_APP_ROUTES = z
  .record(staffLinkKind, z.string())
  .readonly()
  .decode({
    teacherReport: `${ROOT}/teacher-report/`,
    teacherJoin: `${ROOT}/join/`,
  });

const keyOf = (row: LinkRow): string => `${row.host}${row.prefix}`;

const opens =
  (kind: StaffLinkKind) =>
  (row: LinkRow): boolean =>
    `${ROOT}${row.prefix}` === IN_APP_ROUTES[kind];

/**
 * The shared link table's claimed staff row each route opens: hosts and prefixes come from there
 * only. A route with no row fails here, at load, rather than on a teacher's tap.
 */
export const STAFF_ROWS = z
  .record(staffLinkKind, linkRowSchema)
  .readonly()
  .parse(
    Object.fromEntries(
      staffLinkKind.options.map((kind) => [kind, claimedRows('staff').find(opens(kind))]),
    ),
  );

/** The https link as it was sent, for the browser when the app cannot show it. */
export const sentLink = (kind: StaffLinkKind, segment: string): string =>
  `https://${STAFF_ROWS[kind].host}${STAFF_ROWS[kind].prefix}${segment}`;

const ROUTE_OF_ROW = new Map(
  staffLinkKind.options.map((kind) => [keyOf(STAFF_ROWS[kind]), IN_APP_ROUTES[kind]]),
);

/** The route a claimed staff row opens; undefined for every other row. */
export const routeOfRow = (row: LinkRow): string | undefined => ROUTE_OF_ROW.get(keyOf(row));
