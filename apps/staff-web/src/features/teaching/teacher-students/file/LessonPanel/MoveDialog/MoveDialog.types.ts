import type { t } from '@ab/web-kit';
import type { MoveValue } from '@ab/client-core';

export interface MoveDialogProps {
  lessonId: string;
  /** The lesson's current start: the form opens on it. */
  startsAt: string;
  /** Her zone: the day and time are picked on her clock. */
  tz: string;
  onClose: () => void;
  /** The line to show once the move landed. */
  onDone: (message: string) => void;
}

export interface MoveDialogView {
  /** The words this block reads (ar.json / en.json). */
  words: typeof t.teacherLessonPanel;
  value: MoveValue;
  set: (patch: Partial<MoveValue>) => void;
  reason: string;
  setReason: (reason: string) => void;
  /** The 15-minute times, an off-grid current one kept. */
  times: string[];
  /** The first day the date input offers (the server's today in her zone). */
  floor: string;
  /** «Current time: …», «Pick the day and time in your zone (…)». */
  current: string;
  hint: string;
  pending: boolean;
  canSave: boolean;
  error: string | null;
  submit: () => void;
}
