import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createReply,
  refreshReplies,
  updateReply,
} from '@/features/messaging/inbox/saved-replies/lib/api';
import {
  createBody,
  updateBody,
  type ReplyDraft,
} from '@/features/messaging/inbox/saved-replies/lib/reply-draft';
import type { ReplyEditorDialogProps } from './ReplyEditorDialog.types';

export function useReplySave({ reply, scope, onClose }: ReplyEditorDialogProps, draft: ReplyDraft) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      reply
        ? updateReply({ id: reply.id, body: updateBody(draft, !!reply.attachment) })
        : createReply(createBody(draft, scope)),
    onSuccess: async () => {
      await refreshReplies(queryClient);
      onClose();
    },
  });
}
