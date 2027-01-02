import type { EverybodyAsk } from '@ab/client-core';
import type { PlacedLesson } from '@ab/schedule';

export interface EverybodyNoteProps extends Pick<EverybodyAsk, 'kind' | 'students'> {
  /** The lesson whose details have the button that takes one student off; absent without one. */
  placed?: PlacedLesson;
}
