import type { ThreadLesson } from '@ab/shared';
import type { BarAction } from './crm-chat-bar.schemas';

export interface CrmChatBarProps {
  /** The key the chat opened with: the phone, or a teacher's opaque ref. */
  thread: string;
  /** The chat's coming lessons, for the contact sheet. */
  lessons: readonly ThreadLesson[] | undefined;
}

/** One sheet at a time: picking an item of `actions` swaps it for that item's sheet. */
export type CrmSheet = 'actions' | 'assign' | 'snooze' | 'contact';

/** Which writes this viewer may make now (none in a preview). */
export type CrmMay = Readonly<Record<BarAction, boolean>>;

export interface BarItem {
  key: BarAction;
  label: string;
  run: () => void;
}
