import type { ThreadLesson } from '@ab/shared';

export interface CrmChatBarProps {
  /** The key the chat opened with: the phone, or a teacher's opaque ref. */
  thread: string;
  /** The chat's coming lessons, for the contact sheet. */
  lessons: readonly ThreadLesson[] | undefined;
}

export type CrmSheet = 'assign' | 'snooze' | 'contact';
