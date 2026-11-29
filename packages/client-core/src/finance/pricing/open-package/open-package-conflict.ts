import { duplicateOpenPackageSchema } from '@ab/shared';
import { ApiError } from '../../../core/http';

/** The id of the open package a create collided with (409 duplicate_open_package), else null. */
export function openPackageConflict(e: unknown): string | null {
  const parsed = e instanceof ApiError ? duplicateOpenPackageSchema.safeParse(e.body) : null;
  return parsed?.success ? parsed.data.id : null;
}
