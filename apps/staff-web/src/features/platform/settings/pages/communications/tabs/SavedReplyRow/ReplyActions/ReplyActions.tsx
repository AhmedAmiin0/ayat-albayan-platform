import { Button, Icon, IconButton, t, cn } from '@ab/web-kit';
import { CELL } from '@/features/platform/settings/pages/communications/overview/overview-table';
import type { ReplyActionsProps } from './ReplyActions.types';

export function ReplyActions({ title, onEdit, onDelete }: ReplyActionsProps) {
  return (
    <td className={cn(CELL, 'whitespace-nowrap')}>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        aria-label={t.savedReplies.editReply.replace('{title}', title)}
        onClick={onEdit}
      >
        {t.common.edit}
      </Button>
      <IconButton label={t.savedReplies.deleteReply.replace('{title}', title)} onClick={onDelete}>
        <Icon name="trash" />
      </IconButton>
    </td>
  );
}
