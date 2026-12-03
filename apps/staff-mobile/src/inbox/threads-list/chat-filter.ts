import type { ThreadView } from '@ab/shared';
import { LEAD_STATUSES, type LeadStatus } from '@ab/catalog';
import { z } from 'zod';
import { t } from '@ab/mobile-kit';
import type { ChatChoice } from '@/inbox/lists/components/ChatListChips';

/** Waiting-for-reply reads every chat and filters on the client (waitingForReply). */
interface ChoiceQuery {
  unread: boolean;
  list?: string;
  status?: LeadStatus;
}

const listChoice = z.object({ list: z.string() });
const stageChoice = z.object({ stage: z.enum(LEAD_STATUSES) });

export function choiceQuery(choice: ChatChoice): ChoiceQuery {
  if (choice === 'unread') return { unread: true };
  const list = listChoice.safeParse(choice);
  if (list.success) return { unread: false, list: list.data.list };
  const stage = stageChoice.safeParse(choice);
  return stage.success ? { unread: false, status: stage.data.stage } : { unread: false };
}

/** Newest wait first, on the pages loaded so far. */
export function waitingForReply(items: readonly ThreadView[]): ThreadView[] {
  return items
    .filter((th) => th.last_direction === 'inbound')
    .sort((a, b) => Date.parse(b.last_message_at) - Date.parse(a.last_message_at));
}

const isStage = (choice: ChatChoice): boolean => stageChoice.safeParse(choice).success;
const isList = (choice: ChatChoice): boolean => listChoice.safeParse(choice).success;

/** docs/22: the empty-list title shows only when the list is truly empty, not under a search. */
export function threadsEmptyTitle(choice: ChatChoice, search: string): string {
  if (choice === 'unread') return t.inbox.emptyUnread;
  if (choice === 'waiting') return t.inbox.emptyWaiting;
  if (isStage(choice)) return t.inbox.emptyStage;
  return isList(choice) && search === '' ? t.inbox.lists.empty : t.inbox.empty;
}
