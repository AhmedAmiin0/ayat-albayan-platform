import { useId, useRef, useState, type SubmitEvent } from 'react';
import { replyErrorText } from '@/features/messaging/inbox/saved-replies/lib/api';
import { draftOf, type ReplyDraft } from '@/features/messaging/inbox/saved-replies/lib/reply-draft';
import { editorTitle, isBlankDraft, requiredError } from './reply-editor';
import type { ReplyEditorDialogProps } from './ReplyEditorDialog.types';
import { useReplySave } from './use-reply-save';

export function useReplyEditorDialog(props: ReplyEditorDialogProps) {
  const formId = useId();
  const box = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState<ReplyDraft>(() => draftOf(props.reply));
  const [missing, setMissing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const save = useReplySave(props, draft);
  const set = (patch: Partial<ReplyDraft>) => setDraft((d) => ({ ...d, ...patch }));
  return {
    formId,
    box,
    draft,
    set,
    setUploading,
    title: editorTitle(props.reply !== null),
    onClose: props.onClose,
    titleError: requiredError(missing, draft.title),
    bodyError: requiredError(missing, draft.body),
    busy: save.isPending || uploading,
    error: save.isError ? replyErrorText(save.error) : null,
    submit: (e: SubmitEvent) => {
      e.preventDefault();
      const blank = isBlankDraft(draft);
      setMissing(blank);
      if (!blank && !uploading) save.mutate();
    },
  };
}
