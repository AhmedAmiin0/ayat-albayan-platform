import type { LessonView, TimeEditMode } from '@ab/schedule';
import type { EditState } from '@/edit-time/lib/edit-time-body';
import type { editTimeFailure } from '@/edit-time/lib/edit-time-errors';
import type { PayoutLock } from '@/edit-time/lib/edit-time-lock';

export interface EditTimeFormProps {
  lesson: LessonView;
  onClose: () => void;
}

export interface EditTimeEditorProps {
  lesson: LessonView;
  mode: TimeEditMode;
  state: EditState;
  tz: string;
  now: Date;
  lock: PayoutLock | null;
  frozen: boolean;
  failure: ReturnType<typeof editTimeFailure> | null;
  pending: boolean;
  canSave: boolean;
  change: (patch: Partial<EditState>) => void;
  setNotify: (notify: boolean) => void;
  restore: () => void;
  save: () => void;
}
