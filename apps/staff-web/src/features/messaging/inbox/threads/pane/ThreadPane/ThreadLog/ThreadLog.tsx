import { t } from '@ab/web-kit';
import { MessageLog } from '@/features/messaging/inbox/messages/components/MessageLog';
import type { ThreadLogProps } from './ThreadLog.types';

/** A failed background poll keeps the chat and shows a status line above the log. */
export function ThreadLog({ view, fill }: ThreadLogProps) {
  return (
    <>
      {(view.failed || view.chat.problem) && (
        <p role="status" className="shrink-0 px-3 py-1 text-xs text-danger shell:px-0">
          {view.chat.problem ?? t.common.error}
        </p>
      )}
      <MessageLog
        phone={view.phone}
        {...view.chat}
        waitingKeys={view.waiting}
        fill={fill}
        canCall={!view.readOnly}
        lessons={view.context.lessons}
      />
    </>
  );
}
