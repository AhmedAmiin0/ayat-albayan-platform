import type { TeacherEarningView } from '@ab/money';

export interface PayDialogProps {
  teacher: { id: string; name: string };
  selected: ReadonlyMap<string, TeacherEarningView>;
  /** The teacher's whole outstanding balance (used when no session is ticked). */
  outstanding: number;
  onClose: () => void;
  onSaved: (replayed: boolean) => void;
}
