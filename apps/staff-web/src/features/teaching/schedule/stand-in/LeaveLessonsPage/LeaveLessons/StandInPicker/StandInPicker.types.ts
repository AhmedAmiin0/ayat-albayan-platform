import type { CoverRow } from '@ab/shared';
import type { StandInPerson } from '@/features/teaching/schedule/stand-in/decisions';

export interface StandInPickerProps {
  row: CoverRow;
  onClose: () => void;
  onPick: (row: CoverRow, person: StandInPerson) => void;
}
