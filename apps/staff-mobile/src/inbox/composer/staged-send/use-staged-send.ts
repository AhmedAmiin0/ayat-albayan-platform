import { useEffect, useRef } from 'react';
import { useSendStagedFile } from '@/inbox/saved-replies/hooks/send-staged';
import type { StagedFile } from '@/inbox/saved-replies/hooks/use-saved-reply';

/** A picked saved reply's file, sent through the chat's own file send. */
export function useStagedSend(input: {
  phone: string;
  staged: StagedFile | null;
  clearStaged: () => void;
}) {
  const { staged, clearStaged } = input;
  const mutation = useSendStagedFile(input.phone);
  // The chip as it is now, not as it was at the tap: removed or replaced meanwhile → not this file.
  const stagedNow = useRef(staged);
  useEffect(() => {
    stagedNow.current = staged;
  }, [staged]);
  const sendFile = (file: StagedFile | null) => {
    if (!file) return;
    const still = () => stagedNow.current?.requestId === file.requestId;
    mutation.mutate(file, { onSuccess: () => still() && clearStaged() });
  };
  /** After the text went: the chip's file, if it is still the one tapped with it. */
  const sendAfter = (tapped: string | undefined) => {
    const now = stagedNow.current;
    if (now && now.requestId === tapped) sendFile(now);
  };
  return { mutation, sendFile, sendAfter };
}
