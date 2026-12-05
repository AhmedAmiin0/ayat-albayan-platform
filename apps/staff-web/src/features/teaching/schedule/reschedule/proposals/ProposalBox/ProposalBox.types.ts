import type { LessonView } from '@ab/schedule';

export interface ProposalBoxProps {
  lesson: LessonView;
  /** Toast text after the answer; the drawer closes. */
  onDone: (message: string) => void;
  /** Opens the move form on this week, at the asked time. */
  onPickOther: (near: string) => void;
}
