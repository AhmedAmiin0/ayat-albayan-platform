import { Icon, t } from '@ab/web-kit';
import type { ReplyItemProps } from './ReplyItem.types';
import { useReplyItem } from './use-reply-item';

/** Touch screens have no tooltip, so the reason reply is off is also shown in words. */
export function ReplyItem({ blocked, onReply, className }: ReplyItemProps) {
  const { reasonId } = useReplyItem();
  return (
    <>
      <button
        type="button"
        aria-disabled={blocked ? true : undefined}
        aria-describedby={blocked ? reasonId : undefined}
        title={blocked ?? undefined}
        onClick={blocked ? undefined : onReply}
        className={className}
      >
        <Icon name="reply" className="text-ink-3" />
        {t.inbox.reply.action}
      </button>
      {blocked && (
        <p id={reasonId} className="max-w-64 px-3 pb-1 text-2xs text-ink-3">
          {blocked}
        </p>
      )}
    </>
  );
}
