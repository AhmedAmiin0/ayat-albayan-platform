import type { RunningLessonView, RunningViewInput } from './lesson-screen.types';

const MINUTE_MS = 60_000;

/**
 * The banner's facts. «Now» is the server's clock at the read plus the time shown since (rule 22);
 * the banner goes when a lesson_ended card refreshes the read, not by this clock.
 */
export function runningLessonView({ read, elapsedMs }: RunningViewInput): RunningLessonView | null {
  const running = read?.running;
  if (!read || !running) return null;
  const now = Date.parse(read.server_now) + elapsedMs;
  const minutes = Math.max(0, Math.floor((now - Date.parse(running.started_at)) / MINUTE_MS));
  return {
    lessonId: running.lesson_id,
    minutes,
    endsAt: running.ends_at,
    inside: running.inside,
  };
}

/**
 * Milliseconds shown since a read, on the server's clock that read came with: `now` is the
 * screen's server-corrected tick (useNow), so the two clocks never mix. Zero before the read.
 */
export const elapsedSince = (now: Date, serverNow: string | undefined): number =>
  serverNow ? Math.max(0, now.getTime() - Date.parse(serverNow)) : 0;
