import { Icon, IconButton, t, cn } from '@ab/web-kit';
import { CELL } from '@/features/platform/settings/pages/communications/overview/overview-table';
import { ReplyActions } from './ReplyActions';
import { ReplyAttachment } from './ReplyAttachment';
import type { SavedReplyRowProps } from './SavedReplyRow.types';

export function SavedReplyRow({ reply, first, last, manage, moving, ...on }: SavedReplyRowProps) {
  return (
    <tr>
      {manage && (
        <td className={cn(CELL, 'whitespace-nowrap')}>
          <IconButton
            label={t.savedReplies.moveUp.replace('{title}', reply.title)}
            disabled={first || moving}
            onClick={() => on.onMove('up')}
          >
            <Icon name="arrow-up" />
          </IconButton>
          <IconButton
            label={t.savedReplies.moveDown.replace('{title}', reply.title)}
            disabled={last || moving}
            onClick={() => on.onMove('down')}
          >
            <Icon name="arrow-down" />
          </IconButton>
        </td>
      )}
      <th scope="row" className={cn(CELL, 'font-semibold')}>
        <bdi>{reply.title}</bdi>
      </th>
      <td className={cn(CELL, 'text-ink-2')} title={reply.body}>
        {/* A cell ignores max-width: the span keeps the text to one short line. */}
        <span className="block max-w-80 truncate" dir="auto">
          {reply.body}
        </span>
      </td>
      <ReplyAttachment attachment={reply.attachment} />
      {manage && (
        <ReplyActions
          title={reply.title}
          onEdit={() => on.onEdit(reply)}
          onDelete={() => on.onDelete(reply)}
        />
      )}
    </tr>
  );
}
