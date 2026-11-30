import type { PickedStudent } from '@/features/finance/subscriptions/create/StudentPicker';

export interface StudentLineProps {
  student: PickedStudent | null;
  /** A preset student (from the profile) cannot be changed here. */
  preset: boolean;
  onPick: (student: PickedStudent | null) => void;
}
