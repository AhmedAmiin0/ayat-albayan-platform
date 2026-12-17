import type { LessonChatRef } from '@ab/client-core';
import type { LessonWindowView } from '@ab/shared';

export interface LessonPanelProps {
  studentId: string;
  /** Her zone: every time on the panel reads in it. */
  tz: string;
}

export type PanelDialog = 'move' | 'cancel' | null;

export interface LessonPanelView {
  headingId: string;
  /** The teacher's side of this student's chat: its lesson window and running lesson. */
  refs: LessonChatRef;
  /** The lesson whose window is open now, else the next one; null with none ahead. */
  next: LessonWindowView | null;
  loading: boolean;
  /** «Thursday 18 December 5:00 pm», or that no lesson is ahead. */
  when: string;
  /** The window read's server_now: it decides the days the lesson read covers. */
  serverNow: string | undefined;
  /** Why move and cancel are closed (the lesson started); null while open. */
  closedReason: string | null;
  dialog: PanelDialog;
  open: (dialog: PanelDialog) => void;
  join: (lessonId: string) => void;
  notice: string | null;
  done: (message: string) => void;
}
