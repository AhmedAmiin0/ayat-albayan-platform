import { useId, useSyncExternalStore } from 'react';
import type { ComposerExtras } from '@/features/messaging/inbox/composer/lib/composer-extras';
import { getDraft, subscribeDrafts } from '@/features/messaging/inbox/composer/lib/draft-store';
import { optionId } from '@/features/messaging/inbox/saved-replies/components/ReplyOptions';
import {
  getStaged,
  setStaged,
  subscribeStaged,
} from '@/features/messaging/inbox/saved-replies/lib/staged-store';
import { useReplyDialogs } from '@/features/messaging/inbox/saved-replies/hooks/use-reply-dialogs';
import { useReplyValues } from '@/features/messaging/inbox/saved-replies/hooks/use-reply-values';
import {
  useRepliesPicker,
  type RepliesPicker,
} from '@/features/messaging/inbox/saved-replies/hooks/use-replies-picker';
import { useStagedSend } from '@/features/messaging/inbox/saved-replies/hooks/use-staged-send';
import { useMaySend } from '@/features/messaging/inbox/shared/may-send';
import { focusBox, pickReply } from './pick-reply';
import type { ReplyComposerProps } from './ReplyComposer.types';

type FileSend = ReturnType<typeof useStagedSend>;

function boxExtras(picker: RepliesPicker, ids: { boxId: string; listId: string }) {
  const active =
    picker.bySlash && picker.list.length ? optionId(ids.listId, picker.keys.active) : undefined;
  return {
    id: ids.boxId,
    'aria-controls': picker.bySlash ? ids.listId : undefined,
    'aria-activedescendant': active,
  };
}

/** The staged file follows that text only if it is still the one staged. */
function afterSubmit(phone: string, fileSend: FileSend) {
  const at = getStaged(phone)?.requestId;
  if (!at) return undefined;
  return () => {
    const next = getStaged(phone);
    if (next?.requestId === at) fileSend.mutate({ ...next, failed: null });
  };
}

export function useReplyComposer({ thread, context }: ReplyComposerProps) {
  const phone = thread.phone_e164;
  const boxId = useId();
  const listId = useId();
  const draft = useSyncExternalStore(subscribeDrafts, () => getDraft(phone));
  const staged = useSyncExternalStore(subscribeStaged, () => getStaged(phone));
  const values = useReplyValues(thread, context);
  const fileSend = useStagedSend(phone);
  const dialogs = useReplyDialogs('mine');
  const picker = useRepliesPicker({
    text: draft.text,
    enabled: useMaySend(thread),
    onPick: (reply) => {
      pickReply(phone, values, reply);
      focusBox(boxId);
    },
    onClose: () => focusBox(boxId),
  });
  const extras: ComposerExtras = {
    onKey: (e) => picker.bySlash && picker.keys.onKey(e),
    boxProps: boxExtras(picker, { boxId, listId }),
    onSubmit: () => afterSubmit(phone, fileSend),
  };
  return {
    phone,
    listId,
    picker,
    dialogs,
    staged,
    extras,
    filePending: fileSend.isPending,
    repliesPressed: picker.open && !picker.bySlash,
    onRemoveStaged: () => setStaged(phone, null),
    onRetryStaged: () => staged && fileSend.mutate({ ...staged, failed: null }),
  };
}
