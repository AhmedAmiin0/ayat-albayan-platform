import type { CoverRow } from '@ab/shared';
import type { StandInPerson } from '@/features/teaching/schedule/stand-in/decisions';

export interface ByNameProps {
  row: CoverRow;
  onPick: (person: StandInPerson) => void;
}
