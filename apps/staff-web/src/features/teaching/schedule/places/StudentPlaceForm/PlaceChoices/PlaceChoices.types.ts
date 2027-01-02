import type { StudentPlaceView } from '@ab/client-core';
import type { PlaceAction } from '@ab/schedule';

export interface PlaceChoicesProps {
  action: PlaceAction;
  place: StudentPlaceView;
  /** Why the choices could not be read. */
  refusal: string | null;
}
