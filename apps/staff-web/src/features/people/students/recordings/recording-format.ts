import { ApiError, t } from '@ab/web-kit';

const R = t.studentRecordings;
const MB = 1024 * 1024;
const GB = 1024 * MB;

/** `1:02:05` / `12:30`: Western digits, no unit words. Unknown (running, old rows) shows «—». */
export function durationText(seconds: number | null): string {
  if (seconds === null) return R.unknown;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** One decimal over a gigabyte, whole megabytes below. */
export function sizeText(bytes: number | null): string {
  if (bytes === null) return R.unknown;
  if (bytes >= GB) return R.sizeGb.replace('{n}', (bytes / GB).toFixed(1));
  return R.sizeMb.replace('{n}', String(Math.max(1, Math.round(bytes / MB))));
}

/** A teacher without access to this student gets a 403: the section hides instead of erroring. */
export function forbiddenList(list: { isError: boolean; error: unknown }): boolean {
  return list.isError && list.error instanceof ApiError && list.error.status === 403;
}

/** The loaded page when it has recordings, else null. */
export function shownPage<T extends { total: number }>(data: T | undefined): T | null {
  return data && data.total > 0 ? data : null;
}
