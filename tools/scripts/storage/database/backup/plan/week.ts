import { doneAt, HOUR } from './history.ts';
import { type Job, RESTORE_JOB } from './plan.schemas.ts';

const DAY = 24 * HOUR;

/** The last Sunday, 00:00 UTC; on a Sunday its own. */
function weekStart(now: number): number {
  const midnight = Math.floor(now / DAY) * DAY;
  return midnight - new Date(midnight).getUTCDay() * DAY;
}

/** With the copy switched off the job ends green too: only the comparison proves a restore. */
export function isTestedThisWeek(jobs: readonly Job[], now: number): boolean {
  const since = weekStart(now);
  return jobs.some(
    (job) =>
      job.name === RESTORE_JOB &&
      job.conclusion === 'success' &&
      (doneAt(job, 'compare') ?? -Infinity) >= since,
  );
}
