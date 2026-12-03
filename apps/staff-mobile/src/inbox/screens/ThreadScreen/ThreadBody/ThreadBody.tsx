import { ErrorState, KeyboardFrame } from '@ab/mobile-kit';
import { ChatNotice } from '@/inbox/thread/components/ChatNotice';
import { Composer } from '@/inbox/composer/Composer';
import { MessageList } from '@/inbox/messages/components/MessageList';
import { ReplyActionsProvider } from '@/inbox/messages/reply-actions';
import { OwnThreadNote } from '@/inbox/thread/components/OwnThreadNote';
import { SendRating } from '@/inbox/rating/SendRating';
import { isOwnThread } from '@/inbox/thread/hooks/thread-mode';
import type { ThreadBodyProps } from './ThreadBody.types';
import { asksRating, firstStudent, lessonsOf } from './thread-body';

/** The loaded chat with its composer, the retry view when it failed, else nothing yet. */
export function ThreadBody({ phone, query, mode, thread, now }: ThreadBodyProps) {
  const page = query.data?.pages[0];
  const lessons = lessonsOf(page);
  if (!query.data)
    return query.isError ? <ErrorState onRetry={() => void query.refetch()} /> : null;
  return (
    // Composer, quote strip and staged file stay on the keyboard (Android).
    <KeyboardFrame style={{ flex: 1, gap: 4 }}>
      <ReplyActionsProvider phone={phone} lessons={lessons}>
        <MessageList phone={phone} query={query} />
      </ReplyActionsProvider>
      <ChatNotice />
      {asksRating(mode, thread, now) ? <SendRating thread={thread} /> : null}
      {isOwnThread(mode, thread) ? (
        <OwnThreadNote />
      ) : (
        <Composer
          phone={phone}
          thread={thread}
          lessons={lessons}
          student={firstStudent(page)}
          fresh={query.isFetchedAfterMount && thread === null}
        />
      )}
    </KeyboardFrame>
  );
}
