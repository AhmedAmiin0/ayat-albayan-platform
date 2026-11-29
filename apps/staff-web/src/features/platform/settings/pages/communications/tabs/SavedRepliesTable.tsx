import type { SavedReply } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FormAlert } from '@ab/web-kit';
import {
  moveReply,
  refreshReplies,
  replyErrorText,
  SAVED_REPLIES_KEY,
} from '@/features/messaging/inbox';
import { SavedRepliesHead } from './SavedRepliesHead';
import { SavedReplyRow } from './SavedReplyRow';

export interface SavedRepliesTableProps {
  /** The tab's heading id: the table's name. */
  labelledBy: string;
  /** The shared list, by position then title. */
  replies: readonly SavedReply[];
  /** saved_replies.manage: reorder, edit and delete; otherwise read-only. */
  manage: boolean;
  onEdit: (reply: SavedReply) => void;
  onDelete: (reply: SavedReply) => void;
}

/** One row per shared reply: order (up / down, no drag), title, text on one line, file, actions. */
export function SavedRepliesTable({
  labelledBy,
  replies,
  manage,
  onEdit,
  onDelete,
}: SavedRepliesTableProps) {
  const queryClient = useQueryClient();
  const move = useMutation({
    mutationFn: moveReply,
    onSuccess: (lists) => queryClient.setQueryData(SAVED_REPLIES_KEY, lists),
    // Another admin may have moved or deleted it meanwhile: show the list as it is now.
    onError: () => refreshReplies(queryClient),
  });
  return (
    <div className="grid gap-2">
      {move.isError && <FormAlert>{replyErrorText(move.error)}</FormAlert>}
      <div className="overflow-x-auto">
        <table aria-labelledby={labelledBy} className="w-full border-collapse text-sm">
          <SavedRepliesHead manage={manage} />
          <tbody>
            {replies.map((reply, i) => (
              <SavedReplyRow
                key={reply.id}
                reply={reply}
                first={i === 0}
                last={i === replies.length - 1}
                manage={manage}
                moving={move.isPending}
                onMove={(direction) => move.mutate({ id: reply.id, direction })}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
