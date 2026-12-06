import { Pager, QueryState } from '@ab/web-kit';
import { ChatListsBar } from '@/features/messaging/inbox/lists/components/ChatListsBar';
import { ThreadList } from '@/features/messaging/inbox/threads/list/ThreadList';
import { resultTab } from '@/features/messaging/inbox/threads/list/message-hits';
import type { ChatsPaneProps } from './ChatsPane.types';

export function ChatsPane({ lists, list, shown, threads, onFilter, onPage }: ChatsPaneProps) {
  const pagesChats = resultTab(shown, (threads.data?.total ?? 0) > 0) !== 'messages';
  return (
    <>
      {lists && <ChatListsBar active={list} onPick={(next) => onFilter({ list: next })} />}
      <QueryState query={threads} rows={6}>
        {(data) => (
          <>
            <ThreadList
              search={shown}
              threads={data.items}
              onFilter={onFilter}
              total={threads.isPlaceholderData ? undefined : data.total}
            />
            {pagesChats && (
              <Pager
                page={shown.page}
                total={data.total}
                pageSize={data.pageSize}
                onPage={onPage}
              />
            )}
          </>
        )}
      </QueryState>
    </>
  );
}
