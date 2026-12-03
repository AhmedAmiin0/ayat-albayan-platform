import type { JoinableLesson } from '@/classroom/links/use-join-classroom';

export interface JoinClassroomButtonProps {
  lesson: JoinableLesson;
  /**
   * A sheet puts the live button on top (its one primary), the waiting one under the others:
   * it renders the first with `open` and the second with `waiting`. Unset = either, in place.
   */
  only?: 'open' | 'waiting';
}
