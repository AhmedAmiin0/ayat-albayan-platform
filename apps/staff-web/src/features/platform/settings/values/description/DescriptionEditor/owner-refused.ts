import { ApiError, t } from '@ab/web-kit';

const d = t.settingsValues.describe;

/** 403 `owner_permission`: an owned key's description needs the owning module's right. */
export const ownerRefused = (error: unknown): boolean =>
  error instanceof ApiError &&
  error.status === 403 &&
  (error.body as { code?: unknown } | null)?.code === 'owner_permission';

/** The alert under the form once a save failed: the owner's-right note, else the generic one. */
export function saveAlert(failed: boolean, error: unknown): string | undefined {
  if (!failed) return undefined;
  return ownerRefused(error) ? d.readOnlyNote : d.error;
}
