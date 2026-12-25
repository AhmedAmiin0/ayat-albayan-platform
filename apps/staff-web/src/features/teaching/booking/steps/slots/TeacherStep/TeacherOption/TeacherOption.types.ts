import type { BookingTeacherOption } from '@ab/schedule';

export interface TeacherOptionProps {
  option: BookingTeacherOption;
  checked: boolean;
  onPick: () => void;
}
