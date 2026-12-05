import { TabPanel, Tabs, t } from '@ab/web-kit';
import { MessageHits } from '@/features/messaging/inbox/threads/list/message-hits/MessageHits';
import { RESULT_TABS_ID, resultTabOptions } from './result-tabs';
import type { ResultTabsProps } from './ResultTabs.types';

/** One list per view: chats and message hits are two tabs; the Pager pages only chats (docs/66). */
export function ResultTabs({ hits, tab, total, onTab, chats, active }: ResultTabsProps) {
  return (
    <>
      <Tabs
        label={t.inbox.messageSearch.tabs}
        idPrefix={RESULT_TABS_ID}
        value={tab}
        onChange={onTab}
        tabs={resultTabOptions(total)}
      />
      <TabPanel idPrefix={RESULT_TABS_ID} value={tab}>
        {tab === 'chats' ? chats : <MessageHits hits={hits} active={active} />}
      </TabPanel>
    </>
  );
}
