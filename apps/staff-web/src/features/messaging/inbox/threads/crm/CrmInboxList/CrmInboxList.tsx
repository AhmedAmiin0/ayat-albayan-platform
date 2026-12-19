import { RadioChips, Tabs, t } from '@ab/web-kit';
import { AvailabilityToggle } from './AvailabilityToggle';
import type { CrmInboxListProps } from './CrmInboxList.types';
import { CrmRows } from './CrmRows';
import { PreviewAs } from './PreviewAs';
import { TeamNow } from './TeamNow';
import { useCrmInboxList } from './use-crm-inbox-list';

/**
 * The gated list (Main board): preview-as, availability, the channel filter, the tabs a role
 * holds, the admin's team strip, then the chats of the tab.
 */
export function CrmInboxList({ search, today }: CrmInboxListProps) {
  const v = useCrmInboxList();
  return (
    <div className="grid gap-2 pb-2">
      {v.canPreview && <PreviewAs />}
      {v.canAvailability && <AvailabilityToggle />}
      <RadioChips
        name="crm-channel"
        legend={t.crm.inbox.screen.channels}
        options={v.channels}
        value={v.channel}
        onChange={v.setChannel}
        scroll
      />
      <Tabs
        label={t.crm.inbox.actions.assignTitle}
        tabs={v.tabs}
        value={v.tab}
        onChange={v.setTab}
      />
      {v.teamStrip && (
        <TeamNow assignee={v.assignee} onPerson={v.pickPerson} onUnassigned={v.pickUnassigned} />
      )}
      {v.filter ? <CrmRows filter={v.filter} search={search} /> : today}
    </div>
  );
}
