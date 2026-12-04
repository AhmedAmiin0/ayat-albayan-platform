import { IconButton, t, useTheme } from '@ab/mobile-kit';
import { DownIcon, TrashIcon, UpIcon } from '@/inbox';
import type { RowActionsProps } from './RowActions.types';

/** No move at the ends or while a move is saving; 44pt targets. */
export function RowActions(p: RowActionsProps) {
  const { color } = useTheme();
  return (
    <>
      <IconButton
        label={t.savedReplies.moveUp.replace('{title}', p.reply.title)}
        disabled={p.first || p.busy}
        onPress={() => p.onMove('up')}
      >
        <UpIcon color={color.lapis} size={20} />
      </IconButton>
      <IconButton
        label={t.savedReplies.moveDown.replace('{title}', p.reply.title)}
        disabled={p.last || p.busy}
        onPress={() => p.onMove('down')}
      >
        <DownIcon color={color.lapis} size={20} />
      </IconButton>
      <IconButton
        label={t.savedReplies.deleteReply.replace('{title}', p.reply.title)}
        onPress={p.onDelete}
      >
        <TrashIcon color={color.bad} size={20} />
      </IconButton>
    </>
  );
}
