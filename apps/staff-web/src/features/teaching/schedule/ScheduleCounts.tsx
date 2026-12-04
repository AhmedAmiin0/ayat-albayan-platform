import type { LessonView } from '@ab/schedule';
import { t, useLessonStatusText } from '@ab/web-kit';
import { liveCountText, needsConfirmCount } from './lesson/lessons';

/**
 * Counts live lessons only, also while closed ones are shown (T-DATA-8); needs-confirmation only
 * while required; no lessons shows nothing.
 */
export function ScheduleCounts({ shown }: { shown: readonly LessonView[] }) {
  const waiting = needsConfirmCount(shown, useLessonStatusText().required);
  if (shown.length === 0) return null;
  return (
    <>
      <span className="text-sm text-ink-3 tabular-nums">{liveCountText(shown)}</span>
      {waiting > 0 && (
        <span className="text-sm font-bold text-act tabular-nums">{t.schedule.needsConfirmCount.replace('{n}', String(waiting))}</span>
      )}
    </>
  );
}
