import { FormAlert, t } from '@ab/web-kit';
import { ChatActionsProvider } from '@/features/messaging/inbox/shared/ChatActionsProvider';
import { NewThread } from '@/features/messaging/inbox/threads/pane/NewThread';
import { readErrorText } from '@/features/messaging/inbox/threads/pane/read-error';
import { SalesChatFrame } from '@/features/sales/sales-money';
import { ThreadChatBody } from './ThreadChatBody';
import type { ThreadPaneProps } from './ThreadPane.types';
import { useThreadPane } from './use-thread-pane';

/**
 * One conversation (R-LEAD-02, R-MSG-05, R-SUB-01): the log, the reply box and beside it (a sheet
 * from the header under 48rem) the lead's panel or the family's packages; sales gets its chat
 * actions and children line in the header instead. Teacher mode: the log and the reply box only;
 * their own chat with the academy is read-only. Below 900px: a full-screen chat and a full-screen
 * panel sheet. The sales dialogs sit above that switch (SalesChatFrame), so crossing 900px keeps
 * them.
 */
export function ThreadPane(props: ThreadPaneProps) {
  const { detail, view } = useThreadPane(props);
  if (detail.isPending) return <p className="text-sm text-ink-3">{t.common.loading}</p>;
  // A failed background poll (data kept) does not blank the chat: the log shows a status line.
  if (detail.isError && !detail.data) return <FormAlert>{readErrorText(detail.error)}</FormAlert>;
  if (!view) {
    return <NewThread phone={props.phone} lessons={detail.data.pages[0]?.lessons ?? []} />;
  }
  return (
    <ChatActionsProvider thread={view.thread} enabled={view.actionsOn}>
      <SalesChatFrame
        key={props.phone}
        thread={view.thread}
        lists={view.header.lists}
        compact={view.phoneView}
      >
        {(actions) => <ThreadChatBody view={view} actions={actions} />}
      </SalesChatFrame>
    </ChatActionsProvider>
  );
}
