import { useEffect, useRef } from 'react';
import type { GrowingFieldHandle } from '@ab/mobile-kit';
import { useChatActions } from '@/inbox/thread/hooks/chat-actions';

export function useEditFocus() {
  const input = useRef<GrowingFieldHandle | null>(null);
  const editingId = useChatActions().editing?.id;
  useEffect(() => {
    if (editingId) input.current?.focus();
  }, [editingId]);
  return input;
}
