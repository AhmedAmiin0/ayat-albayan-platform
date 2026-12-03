import { ThreadHeaderActions } from '@/inbox/thread/components/ThreadHeaderActions';
import { ChatSearchButton } from '@/inbox/thread/search';
import type { ThreadTrailingProps } from './ThreadTrailing.types';

/** The header's end: the call button, then an admin's actions menu or the chat search. */
export function ThreadTrailing({ admin, call, phone, query, sales }: ThreadTrailingProps) {
  if (!admin) {
    return (
      <>
        {call}
        <ChatSearchButton />
      </>
    );
  }
  return (
    <>
      {call}
      <ThreadHeaderActions phone={phone} data={query.data} sales={sales} />
    </>
  );
}
