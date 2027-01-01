import type { PayMethod } from '@/features/finance/payments';
import type { TeacherEarningView } from '@ab/money';

export interface PayDialogProps {
  teacher: { id: string; name: string };
  selected: ReadonlyMap<string, TeacherEarningView>;
  /** The teacher's whole outstanding balance (used when no session is ticked). */
  outstanding: number;
  /** All that the teacher was paid so far. */
  paid: number;
  onClose: () => void;
  onSaved: (replayed: boolean) => void;
}

export interface PayValues {
  /** Text while typing (Arabic digits too); parseAmount reads it on submit. */
  amount: string;
  method: PayMethod;
  day: string;
  note: string;
  file: File | null;
}

export interface PayLimits {
  ceiling: number;
  maxBytes: number;
}
