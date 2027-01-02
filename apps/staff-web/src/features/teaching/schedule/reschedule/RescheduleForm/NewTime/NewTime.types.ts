import type { LessonView } from '@ab/schedule';
import type { PickedSlotProps } from './PickedSlot/PickedSlot.types';

export interface NewTimeProps extends Omit<PickedSlotProps, 'onDays'> {
  lesson: LessonView;
  /** Whose free hours the grid shows. */
  teacherId: string;
  /** The week the grid opens on. */
  near: string;
  onPick: (startsAt: string) => void;
  onDays: PickedSlotProps['onDays'];
}
