import type { Candidate } from '@/teaching/stand-in/leave-words.types';

export interface TeacherOption {
  teacher: Candidate;
  facts: string;
  /** «suggested», on the proposal only. */
  tag: string | undefined;
  selected: boolean;
  choose: () => void;
}

export interface StandInChoiceView {
  options: readonly TeacherOption[];
  available: string | null;
  /** Why only women stand on the list. */
  note: string | null;
  /** Shows the rest of a long list; null when all of it is shown. */
  more: (() => void) | null;
}
