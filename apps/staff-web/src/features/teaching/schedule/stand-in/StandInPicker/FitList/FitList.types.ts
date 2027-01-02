import type { StandInRow } from '@ab/client-core';
import type { StandInPerson } from '@/features/teaching/schedule/stand-in/decisions';

export interface FitListProps {
  row: StandInRow;
  onPick: (person: StandInPerson) => void;
}
