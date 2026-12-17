import type { MoveValue } from '@ab/client-core';

export interface MoveFormProps {
  lessonId: string;
  /** The lesson's current start: the form opens on it. */
  startsAt: string;
  /** Her zone: the day and time are picked on her clock. */
  tz: string;
  onClose: () => void;
  onDone: (message: string) => void;
}

export interface MoveFormView {
  value: MoveValue;
  set: (patch: Partial<MoveValue>) => void;
  reason: string;
  setReason: (reason: string) => void;
  /** The first day the picker offers (the server's today in her zone). */
  floor: string;
  /** «Pick the day and time in your zone (…)». */
  hint: string;
  pending: boolean;
  canSave: boolean;
  error: string | null;
  submit: () => void;
}
