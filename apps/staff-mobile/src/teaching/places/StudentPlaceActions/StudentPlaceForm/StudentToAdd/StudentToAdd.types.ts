import type { PlaceStudent } from '@ab/client-core';

export interface StudentToAddProps {
  student: PlaceStudent | null;
  onLesson: readonly PlaceStudent[];
  onPick: (student: PlaceStudent | null) => void;
}
