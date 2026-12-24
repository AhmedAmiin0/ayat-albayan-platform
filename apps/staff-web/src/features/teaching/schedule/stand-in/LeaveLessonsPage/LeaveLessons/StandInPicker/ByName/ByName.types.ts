import type { StandInPerson } from '@/features/teaching/schedule/stand-in/decisions';

export interface ByNameProps {
  onPick: (person: StandInPerson) => void;
}
