import type { PlaceAction, PlaceScope } from '@ab/schedule';

/** One change of the students of a booked lesson (R-SCH-13): its own alert, whoever came before. */
export interface PlaceChanged {
  /** The write's clientRequestId. */
  id: string;
  action: PlaceAction;
  scope: PlaceScope;
}
