import type { AudienceTab, LineHealthView, NotificationEntryView } from '@ab/shared';
import { useState } from 'react';
import { Tabs, tabIds, usePhone, t } from '@ab/web-kit';
import { audienceTabs, rowsOf } from '@/features/messaging/notification-catalogue';
import { RuleSheet } from '@/features/messaging/notification-rules/phone/RuleSheet';
import { RulesPanel } from './RulesPanel';
import { fillText } from '@/features/messaging/notification-rules/rule-text';

const r = t.notificationRules;
const TABS_ID = 'rules-audience';
const GUARDIAN = t.notificationCatalogue.audience.guardian;

export interface RulesTableProps {
  entries: readonly NotificationEntryView[];
  lines: readonly LineHealthView[];
  /** The audience tab in view (held by RulesSection, so the unsaved count can show a row's tab). */
  tab: AudienceTab;
  onTab: (tab: AudienceTab) => void;
}

export function RulesTable({ entries, lines, tab, onTab }: RulesTableProps) {
  const phone = usePhone();
  const [open, setOpen] = useState<string | null>(null);
  const tabs = audienceTabs(entries);
  const label = tabs.find((x) => x.value === tab)?.label ?? GUARDIAN;
  const rows = rowsOf(entries, tab);
  const ids = tabIds(TABS_ID, tab);
  const caption = fillText(r.caption, { audience: label });
  const opened = entries.find((e) => e.key === open);
  return (
    <div className="grid min-w-0 gap-2">
      <Tabs
        label={t.settingsPages.audiences} tabs={tabs} value={tab}
        onChange={onTab} idPrefix={TABS_ID}
      />
      <div role="tabpanel" id={ids.panel} aria-labelledby={ids.tab} className="min-w-0">
        <RulesPanel
          tab={tab} rows={rows} lines={lines} label={label} caption={caption} phone={phone}
          onOpen={setOpen}
        />
      </div>
      {phone && opened && <RuleSheet entry={opened} lines={lines} onClose={() => setOpen(null)} />}
    </div>
  );
}
