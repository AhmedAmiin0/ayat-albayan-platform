import { SearchField } from '@/core/ui/form/SearchField';
import { NewChatSheet } from '@/inbox/threads-list/NewChatSheet';
import type { ChatFinderProps } from './ChatFinder.types';
import { ChatResults } from './ChatResults';
import { useChatFinder } from './use-chat-finder';

/** Reach any chat from a list with no search of its own: a search over every chat, a new chat. */
export function ChatFinder({ off, children }: ChatFinderProps) {
  const { words, setWords, label, finding, newChat } = useChatFinder(off);
  return (
    <>
      {off ? null : <SearchField compact onSearch={setWords} label={label} />}
      {finding ? <ChatResults words={words} /> : children}
      {newChat ? <NewChatSheet /> : null}
    </>
  );
}
