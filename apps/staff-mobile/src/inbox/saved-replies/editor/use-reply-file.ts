import { useState } from 'react';
import { useUploadMaxBytes } from '@/core/lib/query/public-config';
import { type ChatFileSource, pickChatFile } from '@/inbox/composer/send-file';
import { uploadReplyFile } from '@/inbox/saved-replies/hooks/api';
import { replyError } from '@/inbox/saved-replies/lib/reply-error';

interface ReplyFileInput {
  onChange: (file: { name: string; path: string }) => void;
  onBusy?: (busy: boolean) => void;
}

/** Picks a file as the chat does and uploads it at once, reporting the upload while it runs. */
export function useReplyFile({ onChange, onBusy }: ReplyFileInput) {
  const maxBytes = useUploadMaxBytes();
  const [busy, setBusyState] = useState(false);
  const setBusy = (next: boolean) => {
    setBusyState(next);
    onBusy?.(next);
  };
  const [error, setError] = useState<string | null>(null);
  const pick = async (source: ChatFileSource) => {
    setError(null);
    try {
      const picked = await pickChatFile(source, maxBytes);
      if (!picked) return;
      setBusy(true);
      const up = await uploadReplyFile(picked);
      onChange(up);
    } catch (e) {
      setError(replyError(e));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, pick };
}
