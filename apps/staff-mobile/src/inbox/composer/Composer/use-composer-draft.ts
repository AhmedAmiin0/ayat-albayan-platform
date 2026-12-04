import { useState } from 'react';
import { useComposerText, useForgetDraftOnLeave } from '@/inbox/composer/draft-store';
import { useComposerSend } from '@/inbox/composer/use-composer-send';
import { useSavedReplyDraft } from '@/inbox/saved-replies/hooks/use-saved-reply';
import type { RowExtra } from './Composer.types';

export function useComposerDraft(phone: string, staff: boolean) {
  const [text, setText] = useComposerText(phone);
  const replies = useSavedReplyDraft({ text, setText, enabled: staff });
  useForgetDraftOnLeave(phone, replies.staged ? text : null);
  const send = useComposerSend({ phone, text, setText, ...replies });
  // Why a photo / PDF did not go (AttachFile), until the next pick.
  const [fileError, setFileError] = useState<string | null>(null);
  const onText = (v: string) => {
    replies.typed(v);
    setText(v);
    send.renew();
  };
  const onSend = () => {
    replies.dismiss();
    send.sendText();
  };
  const rowOf = (extra: RowExtra) => ({
    ...extra,
    text,
    onText,
    onLeave: replies.dismiss,
    onReplies: replies.open,
    onFileError: setFileError,
    onSend,
    staged: replies.staged !== null,
    sending: send.pending,
    blocked: send.blocked,
  });
  return { replies, send, fileError, rowOf };
}
