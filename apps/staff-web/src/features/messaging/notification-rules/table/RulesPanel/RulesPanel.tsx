import { ScrollX, t } from '@ab/web-kit';
import { RulePhoneRow } from '@/features/messaging/notification-rules/phone/RulePhoneRow';
import { RuleRow } from '@/features/messaging/notification-rules/table/RuleRow';
import { ManualTable } from '@/features/messaging/notification-rules/table/ManualTable';
import type { RulesPanelProps } from './RulesPanel.types';

export function RulesPanel(props: RulesPanelProps) {
  const { tab, rows, lines, label, caption, phone, onOpen } = props;
  const r = t.notificationRules;
  const desktop = [
    r.columns.name,
    r.columns.channels,
    r.columns.number,
    r.columns.state,
    r.columns.switch,
  ];
  const head = 'border-b border-rule-strong px-2 py-1.5 text-start text-xs font-semibold text-ink-3';
  if (rows.length === 0) {
    return <p className="py-3 text-sm text-ink-3">{t.settingsPages.audienceEmpty}</p>;
  }
  if (tab === 'manual') return <ManualTable rows={rows} caption={caption} />;
  return (
    <ScrollX label={label}>
      <table className="w-full border-collapse sm:min-w-[52rem]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {(phone ? [r.columns.name, r.columns.switch] : desktop).map((col) => (
              <th key={col} scope="col" className={head}>
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((entry) =>
            phone
              ? <RulePhoneRow key={entry.key} entry={entry} onOpen={onOpen} />
              : <RuleRow key={entry.key} entry={entry} lines={lines} />,
          )}
        </tbody>
      </table>
    </ScrollX>
  );
}
