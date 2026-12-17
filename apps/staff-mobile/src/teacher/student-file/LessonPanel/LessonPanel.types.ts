import type { LessonChatRef } from '@ab/client-core';
import type { LessonWindowView } from '@ab/shared';

export interface LessonPanelProps {
  studentId: string;
  /** Her zone: every time on the panel reads in it. */
  tz: string;
}

export type PanelForm = 'move' | 'cancel' | null;

export interface LessonPanelView {
  /** The teacher's side of this student's chat: its lesson window and running lesson. */
  refs: LessonChatRef;
  /** The lesson whose window is open now, else the next one; null with none ahead. */
  next: LessonWindowView | null;
  /** «Thursday 18 December 17:00», or that no lesson is ahead. */
  when: string;
  /** The window read's server_now: it decides the days the lesson read covers. */
  serverNow: string | undefined;
  /** Why move and cancel are closed (the lesson started); null while open. */
  closedReason: string | null;
  form: PanelForm;
  open: (form: PanelForm) => void;
  join: (lessonId: string) => void;
  busy: boolean;
  error: string | null;
  notice: string | null;
  done: (message: string) => void;
}
