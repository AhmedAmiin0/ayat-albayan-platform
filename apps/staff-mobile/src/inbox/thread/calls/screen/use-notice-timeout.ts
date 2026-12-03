import type { NoticeAction } from '@ab/client-core';
import { useEffect } from 'react';

/** A notice closes itself after this long (ms); one with an action stays until closed. */
const CALL_NOTICE_MS = 6000;

interface NoticeTimeout {
  text: string;
  action: NoticeAction | null;
  onDismiss: () => void;
}

/** Closes an action-less notice after a while; a new text starts the wait again. */
export function useNoticeTimeout({ text, action, onDismiss }: NoticeTimeout): void {
  useEffect(() => {
    if (action) return;
    const timer = setTimeout(onDismiss, CALL_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [text, action, onDismiss]);
}
