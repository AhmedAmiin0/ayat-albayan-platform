import { useIsMutating } from '@tanstack/react-query';
import { useId, useRef, useState } from 'react';
import { useReplyTarget } from '@/features/messaging/inbox/composer/lib/use-reply-target';
import { captionBox, fileErrorText } from './file-send';
import type { FileComposerProps, FileComposerState } from './FileComposer.types';
import { useFileSend } from './use-file-send';

/** A failed send keeps its clientRequestId so resending the file is the same request (rule 8). */
export function useFileComposer({ phone, file, onDone }: FileComposerProps): FileComposerState {
  const errorId = useId();
  const [caption, setCaption] = useState('');
  const requestId = useRef(crypto.randomUUID());
  const box = useRef<HTMLInputElement>(null);
  const reply = useReplyTarget(box);
  const send = useFileSend({ phone, replyDone: reply.done, onDone });
  const pending = useIsMutating({ mutationKey: ['inbox-send', phone] }) > 0;
  const error = send.isError && !pending ? fileErrorText(send.error) : null;
  return {
    captionBox: box,
    caption,
    setCaption,
    pending,
    error,
    errorId,
    box: captionBox(error, errorId),
    onSubmit: (e) => {
      e.preventDefault();
      if (pending) return;
      send.mutate({
        phone,
        clientRequestId: requestId.current,
        file,
        caption,
        replyTo: reply.replyTo,
      });
    },
  };
}
