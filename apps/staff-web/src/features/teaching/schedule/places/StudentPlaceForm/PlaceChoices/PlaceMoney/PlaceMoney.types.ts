import type { PlaceLines, StudentPlaceView } from '@ab/client-core';

export interface PlaceMoneyProps {
  place: Pick<StudentPlaceView, 'counted' | 'setCounted' | 'isSaving'>;
  lines: Pick<PlaceLines, 'money' | 'early'>;
}
