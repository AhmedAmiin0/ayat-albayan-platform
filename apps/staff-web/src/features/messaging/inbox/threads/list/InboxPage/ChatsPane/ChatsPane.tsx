import { Pager, ListSkeleton, t } from '@ab/web-kit';
import { ChatListsBar } from '@/features/messaging/inbox/lists/components/ChatListsBar';
import { ThreadList } from '@/features/messaging/inbox/threads/list/ThreadList';
import type { ChatsPaneProps } from './ChatsPane.types';

export function ChatsPane({ lists, list, shown, threads, onFilter, onPage }: ChatsPaneProps) {
  return (
    <>
      {lists && <ChatListsBar active={list} onPick={(next) => onFilter({ list: next })} />}
      {threads.isError && <p role="alert">{t.common.error}</p>}
      {threads.isPending && <ListSkeleton rows={6} />}
      {threads.data && (
        <>
          <ThreadList
            search={shown}
            threads={threads.data.items}
            onFilter={onFilter}
            total={threads.isPlaceholderData ? undefined : threads.data.total}
          />
          <Pager
            page={shown.page}
            total={threads.data.total}
            pageSize={threads.data.pageSize}
            onPage={onPage}
          />
        </>
      )}
    </>
  );
}
