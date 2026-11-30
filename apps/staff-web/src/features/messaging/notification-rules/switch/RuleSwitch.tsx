import type { NotificationEntryView } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { RuleRowState } from '@/features/messaging/notification-rules/table/use-rule-row';
import { LiveSwitch } from './LiveSwitch';
import { onOffWord } from './RuleSwitchInput';

const r = t.notificationRules;

/** A locked row says so; a row this user cannot edit shows its state as a word. */
export function RuleSwitch({
  entry,
  row,
}: {
  entry: NotificationEntryView;
  row: RuleRowState | null;
}) {
  if (entry.locked) return <span className="text-xs text-ink-2">{r.locked}</span>;
  if (!row) {
    const on = entry.rule ? entry.rule.enabled : entry.blocker !== 'row_off';
    return <span className="text-xs text-ink-2">{onOffWord(on)}</span>;
  }
  return <LiveSwitch entry={entry} row={row} />;
}
