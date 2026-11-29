import type { ChatListRef, SubscriptionBadge, ThreadDetail, ThreadView } from '@ab/shared';
import type { Dispatch, SetStateAction } from 'react';
import type { InboxLead } from '@/features/messaging/inbox/api/api';
import type { LeadNotice } from '@/features/messaging/inbox/lead/LeadPanel';
import type { InboxMode } from '@/features/messaging/inbox/shared/mode';
import type { InboxSearch } from '@/features/messaging/inbox/shared/search';
import type { useThreadLog } from '@/features/messaging/inbox/threads/pane/anchor';

export interface ThreadPaneProps {
  phone: string;
  listSearch: InboxSearch;
}

export type LeadName = Pick<InboxLead, 'qualification'>;

export interface TemplateState {
  key: string;
  status: string;
}

/** What the open chat reads from the queries and the pane's own state. */
export interface ThreadChatInput extends ThreadPaneProps {
  mode: InboxMode;
  send: boolean;
  first: ThreadDetail | undefined;
  headingId: string;
  phoneView: boolean;
  chat: ReturnType<typeof useThreadLog>;
  failed: boolean;
  templates: readonly TemplateState[] | undefined;
  studentName: string | null;
  meId: string | undefined;
  sheet: boolean;
  setSheet: Dispatch<SetStateAction<boolean>>;
  notice: LeadNotice | null;
  setNotice: Dispatch<SetStateAction<LeadNotice | null>>;
}

export interface ComposerContext {
  studentName: string | null;
  firstStudentName: string | null;
  teacherName: ThreadView['teacher_name'];
  lessons: ThreadDetail['lessons'];
}

/** The header's props shared by the wide and the phone header. */
export interface ThreadHeaderData {
  thread: ThreadView;
  listSearch: InboxSearch;
  headingId: string;
  badge: SubscriptionBadge | null;
  lists: readonly ChatListRef[] | undefined;
  callable: boolean;
}

/** The open chat, every value its parts render from. */
export interface ThreadChatView extends ThreadChatInput {
  thread: ThreadView;
  waiting: Set<string>;
  context: ComposerContext;
  people: ThreadDetail['people'] | null;
  family: ThreadDetail['people'] | null;
  isLead: boolean;
  panel: boolean;
  sheetOpen: boolean;
  readOnly: string | null;
  /** Off for a read-only chat and in teacher mode. */
  actionsOn: boolean;
  header: ThreadHeaderData;
}
