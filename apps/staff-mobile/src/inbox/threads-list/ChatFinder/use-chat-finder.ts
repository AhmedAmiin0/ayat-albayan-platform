import { useState } from 'react';
import { useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import { searchLabel } from '@/inbox/threads-list/chat-filter';

export function useChatFinder(off: boolean) {
  const admin = useThreadMode().kind === 'admin';
  const [words, setWords] = useState('');
  return {
    words,
    setWords,
    label: searchLabel(admin),
    finding: !off && words !== '',
    newChat: !off && admin,
  };
}
