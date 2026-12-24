import { staffDepartmentRoutes, staffPaperKindRoutes, staffRoutes } from '@ab/shared';

/** Events refresh these sooner (staff-live.ts); a stale read only waits this long. */
export const STAFF_STALE_MS = 30_000;

/** Of every read that says something of a paper: a phone keeps none of it (docs/81-hr-plan). */
export const PAPERS_FRESH = {
  staleTime: STAFF_STALE_MS,
  meta: { noPersist: true },
} as const;

/**
 * THE key factory of the staff file: the prefixes its reads sit under, as their routes key them.
 * `people` reaches every page, file, ending and paper of anybody; `me` the own page and papers.
 */
export const staffKeys = {
  people: (): readonly unknown[] => staffRoutes.list.key.all,
  departments: (): readonly unknown[] => staffDepartmentRoutes.list.key.all,
  paperKinds: (): readonly unknown[] => staffPaperKindRoutes.list.key.all,
  me: (): readonly unknown[] => staffRoutes.me.key.all,
};
