import type { CallView, MessageView, ThreadLesson } from '@ab/shared';
import type { LogAnchor } from '@/features/messaging/inbox/messages/lib/use-anchor-scroll';
import type { LogItem } from '@/features/messaging/inbox/messages/lib/day-groups';

export interface MessageLogProps {
  /** The chat's number: her own last send in it (own-send) snaps the log down. */
  phone: string;
  /** Oldest → newest. */
  messages: MessageView[];
  hasMore: boolean;
  loadingOlder: boolean;
  onOlder: () => void;
  /** Template keys not approved on Meta yet (their queued rows wait). */
  waitingKeys: ReadonlySet<string>;
  /**
   * From 900px (`shell`) the log fills its column with the reply box pinned under it; a side
   * panel never stacks under it (docs/66 §2). `phone` (< 900px): the full-screen chat, where the
   * log fills the room between the header and the composer.
   */
  fill?: 'shell' | 'phone';
  /** May this user call from this chat: its call entries (docs/28) then call back when tapped. */
  canCall?: boolean;
  /** The family's next open lessons for the reply notes' actions; none means no actions. */
  lessons?: readonly ThreadLesson[];
  /** The window around a search hit (docs/37) is never pinned and always offers the newest. */
  anchor?: LogAnchor | undefined;
}

export type LogViewProps = Omit<MessageLogProps, 'lessons'> & {
  calls?: readonly CallView[] | undefined;
};

export interface LogItemsInput {
  messages: readonly MessageView[];
  now: Date;
  calls?: readonly CallView[] | undefined;
  hasMore: boolean;
  anchor?: LogAnchor | undefined;
}

export interface LogItemsProps {
  items: readonly LogItem[];
  now: Date;
  corrected: ReadonlyMap<string, string>;
  waitingKeys: ReadonlySet<string>;
  canCall: boolean;
}
