import type { StandInRow } from '@ab/client-core';
import type { StandInPerson } from '@/features/teaching/schedule/stand-in/decisions';

export interface StandInPickerProps<Row extends StandInRow = StandInRow> {
  row: Row;
  /** What happens once somebody is chosen, where it is more than a mark in a list. */
  note?: string;
  onClose: () => void;
  onPick: (row: Row, person: StandInPerson) => void;
}
