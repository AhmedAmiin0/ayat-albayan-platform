import { useServerNow } from '@ab/client-core';
import type { ThreadDetail, ThreadView } from '@ab/shared';
import { formatPhone } from '@ab/core';
import { useLocalSearchParams } from 'expo-router';
import { backWithin } from '@/core/nav/back-within';
import { useHolds, t, ltr, Screen, Avatar } from '@ab/mobile-kit';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { ChatActionsProvider } from '@/inbox/thread/components/ChatActionsProvider';
import { ChatHeader } from '@/inbox/thread/components/ChatHeader';
import { CallButton } from '@/inbox/thread/calls/entries/CallButton';
import { clockAt, kindLabel } from '@/inbox/shared/format';
import { useHeaderStudents } from '@/inbox/thread/components/HeaderStudents';
import {
  isOwnThread,
  threadBase,
  useThreadMode,
  type ThreadMode,
} from '@/inbox/thread/hooks/thread-mode';
import { useInboxRead } from '@/inbox/thread/hooks/inbox-sync';
import { useThread } from '@/inbox/thread/hooks/use-thread';
import { useLastMessageLine } from '@/inbox/thread/hooks/use-last-message';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { ThreadBody } from './ThreadBody';
import { ThreadPanel } from './ThreadPanel';
import { ThreadTrailing } from './ThreadTrailing';
import type { ClockCycle } from '@ab/time';

type ThreadQuery = ReturnType<typeof useThread>;

/**
 * The phone icon: only once the chat is loaded (no flash), never in a teacher's own chat (docs/28).
 */
const callable = (mode: ThreadMode, thread: ThreadView | null): boolean =>
  thread !== null && !isOwnThread(mode, thread);

/** The contact's initials (contacts never carry a photo), toned by the number as in the list. */
const contactAvatar = (thread: ThreadView | null, phone: string) => (
  <Avatar name={thread?.display_name ?? ''} id={phone} decorative />
);

/** The contact's name; else a teacher sees who the number is, staff the number itself. */
const titleOf = (thread: ThreadView | null, teacher: boolean, phone: string): string =>
  thread?.display_name ?? (teacher ? kindLabel(thread) : ltr(formatPhone(phone)));

/** A thread saved before `people` existed has none. */
function studentsOf(query: ThreadQuery): ThreadDetail['people']['students'] {
  const page: Partial<Pick<ThreadDetail, 'people'>> | undefined = query.data?.pages[0];
  return page?.people?.students ?? [];
}

/** Offline: when the saved thread was fetched. Else who the number is, then the number if named. */
function subtitleOf(
  phone: string,
  query: ThreadQuery,
  who: { teacher: boolean; cycle: ClockCycle; tz: string },
): string {
  const { teacher, cycle, tz } = who;
  if (query.isError && query.dataUpdatedAt > 0) {
    return t.mobile.lastUpdated.replace('{time}', clockAt(query.dataUpdatedAt, cycle, tz));
  }
  const thread = query.data?.pages[0]?.thread;
  return thread?.display_name && !teacher
    ? `${kindLabel(thread)} · ${ltr(formatPhone(phone))}`
    : kindLabel(thread);
}

/** R-MOB-02, R-MSG-05, R-MOB-03: teachers get no subscription panel and a read-only own chat. */
export function ThreadScreen() {
  const now = useServerNow();
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const { phone = '' } = useLocalSearchParams<{ phone?: string }>();
  const mode = useThreadMode();
  const base = useTreeBase();
  const teacher = mode.kind === 'teacher';
  const admin = mode.kind === 'admin';
  const sales = useHolds('self.sales');
  const query = useThread(phone);
  // Opening the chat reads it on the server: its unread badge leaves the list at once.
  useInboxRead(phone, query);
  const thread = query.data?.pages[0]?.thread ?? null;
  const lastMessage = useLastMessageLine(thread?.last_inbound_at);
  // Pushed from the tabs, back pops the whole chat group; a cold start on the chat opens its list.
  const title = titleOf(thread, teacher, phone);
  const call = <CallButton phone={phone} name={title} canSend={callable(mode, thread)} />;
  const students = useHeaderStudents(admin ? studentsOf(query) : []);
  const back = () => backWithin(inTree(base, threadBase(mode)));
  return (
    // Reply and forward state belongs to this chat; another chat starts clean.
    <ChatActionsProvider key={phone} phone={phone} thread={thread}>
      <Screen chat>
        <ChatHeader
          title={title}
          subtitle={subtitleOf(phone, query, { teacher, cycle, tz })}
          status={lastMessage}
          onBack={back}
          avatar={contactAvatar(thread, phone)}
          onTitlePress={students.onPress}
          trailing={
            <ThreadTrailing admin={admin} call={call} phone={phone} query={query} sales={sales} />
          }
        />
        {students.sheet}
        <ThreadPanel admin={admin} sales={sales} thread={thread} query={query} phone={phone} />
        <ThreadBody phone={phone} query={query} mode={mode} thread={thread} now={now} />
      </Screen>
    </ChatActionsProvider>
  );
}
