import { renewalOverlapSchema, type RenewalOverlap } from '@ab/shared';
import { ApiError } from '../../../core/http';

/** The 400 renewal_overlaps_current's first allowed day and the package in the way, else null. */
export function openPackageOverlap(e: unknown): RenewalOverlap | null {
  const parsed = e instanceof ApiError ? renewalOverlapSchema.safeParse(e.body) : null;
  return parsed?.success ? parsed.data : null;
}
