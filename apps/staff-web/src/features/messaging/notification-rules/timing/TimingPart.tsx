import type { NotificationEntryView } from '@ab/shared';
import { type Clock, useClock, t } from '@ab/web-kit';
import { timingText } from '@/features/messaging/notification-rules/rule-text';
import type { RuleRowState } from '@/features/messaging/notification-rules/table/use-rule-row';
import { RenewalTiming } from './RenewalTiming';
import { TimingEditor } from './TimingEditor';

const tm = t.notificationRules.timing;

/** Today's v1 timing in words (rows without a timing of their own: staff pushes). */
function legacyText(entry: NotificationEntryView): string | null {
  if (!entry.timing) return null;
  return t.notificationCatalogue.timing[entry.timing.key].replace('{value}', entry.timing.value);
}

/** The timing in words for a row that is not being edited. */
function readOnlyText(entry: NotificationEntryView, clock: Clock): string | null {
  const text = entry.rule ? timingText(entry.key, entry.rule.timing, clock) : null;
  return text ?? legacyText(entry);
}

/** renewal_due is shown by reference to the values page. */
export function TimingPart({
  entry,
  row,
}: {
  entry: NotificationEntryView;
  row: RuleRowState | null;
}) {
  const clock = useClock();
  if (entry.key === 'renewal_due') return <RenewalTiming entry={entry} linked={row !== null} />;
  if (entry.key === 'lesson_join_link') {
    return <span className="text-xs text-ink-2">{tm.withReminder}</span>;
  }
  if (row?.draft.timing) {
    return (
      <TimingEditor
        draft={row.draft.timing}
        onChange={(timing) => row.set({ timing })}
        disabled={row.saving}
        error={row.result.ok ? null : row.result.error}
      />
    );
  }
  const shown = readOnlyText(entry, clock);
  return shown ? <span className="text-xs text-ink-2">{shown}</span> : null;
}
