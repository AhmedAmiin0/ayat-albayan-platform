import type { PlaceStudent } from '@ab/client-core';

export interface StudentToAddProps {
  student: PlaceStudent | null;
  onLesson: readonly PlaceStudent[];
  onPick: (student: PlaceStudent | null) => void;
  /** While it saves, the student stays the one that was sent. */
  isHeld: boolean;
}
