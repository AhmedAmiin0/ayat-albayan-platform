import type { PlaceLine, StudentPlaceView } from '@ab/client-core';

export interface PlaceMoneyProps {
  place: Pick<StudentPlaceView, 'counted' | 'setCounted'>;
  line: PlaceLine | null;
}
