import { ThreadHeader } from '@/features/messaging/inbox/threads/pane/ThreadHeader';
import { ThreadPaneWide } from '@/features/messaging/inbox/threads/pane/ThreadPaneWide';
import { ThreadLog } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadLog';
import { ThreadPhoneBody } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadPhoneBody';
import { ThreadReply } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadReply';
import { ThreadSalesLine } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadSalesLine';
import { ThreadSheetOpener } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadSheetOpener';
import { ThreadSide } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadSide';
import { ThreadToast } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadToast';
import type { ThreadChatBodyProps } from './ThreadChatBody.types';

export function ThreadChatBody({ view, actions }: ThreadChatBodyProps) {
  if (view.phoneView) return <ThreadPhoneBody view={view} actions={actions} />;
  return (
    <ThreadPaneWide
      labelledBy={view.headingId}
      header={
        <ThreadHeader
          {...view.header}
          line={<ThreadSalesLine view={view} />}
          action={
            <>
              {view.panel && (
                <span className="@3xl/thread:hidden">
                  <ThreadSheetOpener view={view} />
                </span>
              )}
              {actions}
            </>
          }
        />
      }
      log={<ThreadLog view={view} fill="shell" />}
      reply={<ThreadReply view={view} />}
      aside={view.panel}
      side={<ThreadSide view={view} />}
      toast={!view.sheetOpen && <ThreadToast view={view} />}
    />
  );
}
