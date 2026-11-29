import { PhoneChat } from '@/features/messaging/inbox/threads/pane/PhoneChat';
import { ThreadHeaderPhone } from '@/features/messaging/inbox/threads/pane/ThreadHeaderPhone';
import { ThreadLog } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadLog';
import { ThreadReply } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadReply';
import { ThreadSalesLine } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadSalesLine';
import { ThreadSheetOpener } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadSheetOpener';
import { ThreadToast } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadToast';
import type { ThreadPhoneBodyProps } from './ThreadPhoneBody.types';

/** Below 900px: a full-screen chat, its panel in a full-screen sheet. */
export function ThreadPhoneBody({ view, actions }: ThreadPhoneBodyProps) {
  return (
    <PhoneChat labelledBy={view.headingId}>
      <ThreadHeaderPhone
        {...view.header}
        line={<ThreadSalesLine view={view} />}
        action={
          <>
            <ThreadSheetOpener view={view} />
            {actions}
          </>
        }
      />
      <ThreadLog view={view} fill="phone" />
      <ThreadReply view={view} />
      {!view.sheetOpen && <ThreadToast view={view} />}
    </PhoneChat>
  );
}
