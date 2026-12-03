import { EmptyState, paneScroll, t, cn } from '@ab/web-kit';
import { InboxListHead } from '@/features/messaging/inbox/threads/list/InboxListHead';
import { ChatAnchorContext } from '@/features/messaging/inbox/shared/chat-anchor';
import { ThreadPane } from '@/features/messaging/inbox/threads/pane/ThreadPane';
import { CallsLog, CallsTabs } from '@/features/messaging/calls';
import { ChatsPane } from './ChatsPane';
import type { InboxPageProps } from './InboxPage.types';
import { useInboxPage } from './use-inbox-page';

/** Teacher mode shows only the teacher's own families, scoped by the API (R-LEAD-02). */
export function InboxPage(props: InboxPageProps) {
  const p = useInboxPage(props);
  return (
    /* From 900px the inbox is exactly the frame's height: the browser page never scrolls, the
       list, the log and the side panel each scroll on their own. Phones: one pane, it flows. */
    <ChatAnchorContext value={p.anchor}>
      <div
        data-testid="inbox-layout"
        className="grid flex-auto gap-4 shell:h-0 shell:min-h-[400px] shell:grid-cols-[clamp(300px,30%,400px)_minmax(0,1fr)] shell:grid-rows-[minmax(0,1fr)]"
      >
        <div
          className={cn(
            'min-w-0 transition-opacity duration-[120ms]',
            paneScroll,
            p.phone && 'max-shell:hidden',
            p.threads.isPlaceholderData && 'opacity-60',
          )}
          aria-busy={p.threads.isPlaceholderData || undefined}
        >
          <InboxListHead
            total={p.threads.data?.total}
            head={props.head}
            onOpen={(next) => props.onSearch({ ...p.listSearch, phone: next })}
          />
          <CallsTabs
            calls={p.callsLog}
            onPick={(calls) => p.filter({ calls: calls || undefined })}
          />
          {p.callsLog ? (
            <CallsLog />
          ) : (
            <ChatsPane
              lists={p.lists}
              list={p.list}
              shown={p.shown}
              threads={p.threads}
              onFilter={p.filter}
              onPage={(page) => props.onSearch({ ...p.shown, page })}
            />
          )}
        </div>
        {p.phone ? (
          <ThreadPane key={p.phone} phone={p.phone} listSearch={p.listSearch} />
        ) : (
          <EmptyState title={t.inbox.pickThread} className="self-start max-shell:hidden">
            {t.inbox.pickThreadHint}
          </EmptyState>
        )}
      </div>
    </ChatAnchorContext>
  );
}
