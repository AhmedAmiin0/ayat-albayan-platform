import type { ThreadView } from '@ab/shared';
import { EmptyState, t, useNow } from '@ab/web-kit';
import type { InboxResultTab } from '@/features/messaging/inbox/shared/result-tab.schemas';
import type { InboxSearch } from '@/features/messaging/inbox/shared/search';
import { ThreadRow } from './ThreadRow';
import { emptyTitle } from './empty-title';
import { ResultTabs, SearchHead, resultTab, useMessageHits } from './message-hits';

export interface ThreadResultsProps {
  search: InboxSearch;
  threads: ThreadView[];
  total: number | undefined;
  onTab: (tab: InboxResultTab) => void;
}

/** A search of 3+ characters splits chats and message hits into two tabs (docs/66 UX-R2-53). */
export function ThreadResults({ search, threads, total, onTab }: ThreadResultsProps) {
  // One ticking clock for every row (not one timer per row): the times turn into dates at midnight.
  const now = useNow();
  // The box is already debounced (ColumnFilterText): its value is the query.
  const hits = useMessageHits(search.q ?? '');
  const tab = resultTab(search, threads.length > 0);
  const chats =
    threads.length === 0 ? (
      <EmptyState title={emptyTitle(search)} />
    ) : (
      <ul aria-label={t.inbox.title} className="border-t border-rule">
        {threads.map((th) => (
          <ThreadRow
            key={th.phone_e164}
            thread={th}
            search={search}
            active={th.phone_e164 === search.phone}
            now={now}
          />
        ))}
      </ul>
    );
  return (
    <>
      <SearchHead hits={hits} />
      {tab ? (
        <ResultTabs
          hits={hits}
          tab={tab}
          total={total}
          onTab={onTab}
          chats={chats}
          active={search.msg}
        />
      ) : (
        chats
      )}
    </>
  );
}
