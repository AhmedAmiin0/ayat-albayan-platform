import { t } from '@ab/web-kit';
import { fill, formatAt } from '@/features/platform/google-sync/google-format';
import type { OwnerCountsProps } from './OwnerCounts.types';
import { useOwnerCounts } from './use-owner-counts';

/** Managed and script events, then when the owner last changed. */
export function OwnerCounts({ view }: OwnerCountsProps) {
  const clock = useOwnerCounts();
  return (
    <p className="text-xs text-ink-3 tabular-nums">
      {fill(t.googleSync.teacherCalendar.managed, { n: view.managed })}
      {t.common.listSeparator}
      {fill(t.googleSync.teacherCalendar.scriptPresent, { n: view.script_event_present })}
      {view.changed_at &&
        `${t.common.listSeparator}${fill(t.googleSync.teacherCalendar.changedAt, { at: formatAt(view.changed_at, clock) })}`}
    </p>
  );
}
