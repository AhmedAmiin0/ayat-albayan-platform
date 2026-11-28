import { TabPanel, Tabs, t } from '@ab/web-kit';
import { UsersTable } from '@/features/platform/short-links/detail/UsersTable';
import { VisitorsTable } from '@/features/platform/short-links/detail/VisitorsTable';
import { linkTabs } from './link-tabs';
import type { LinkListsProps } from './LinkLists.types';

export const LINK_TABS_ID = 'link-lists';

/** One list per view: the invited people or the visitor log (docs/66 §1). */
export function LinkLists({ link, tab, onTab }: LinkListsProps) {
  const tabs = linkTabs(link);
  return (
    <div className="mt-4 grid min-w-0">
      <Tabs
        label={t.shortLinks.detail.tabs.label}
        tabs={tabs}
        value={tab}
        onChange={onTab}
        idPrefix={LINK_TABS_ID}
      />
      <TabPanel idPrefix={LINK_TABS_ID} value={tab}>
        {tab === 'recipients' ? <UsersTable link={link} /> : <VisitorsTable link={link} />}
      </TabPanel>
    </div>
  );
}
