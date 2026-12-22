import { crmHandleSchema } from '../contracts';

// A profile link pasted instead of a handle: its first path segment is the handle.
const PROFILE_URL =
  /^(?:https?:\/\/)?(?:www\.|m\.)?(?:instagram|facebook|fb)\.com(?:\/([^/?#]*))?/i;

/** The handle as stored (no «@», lower case), or null when the cell holds none. */
export function normalizeHandle(raw: string): string | null {
  const trimmed = raw.trim();
  const url = PROFILE_URL.exec(trimmed);
  const parsed = crmHandleSchema.shape.handle.safeParse(url === null ? trimmed : (url[1] ?? ''));
  return parsed.success ? parsed.data : null;
}
