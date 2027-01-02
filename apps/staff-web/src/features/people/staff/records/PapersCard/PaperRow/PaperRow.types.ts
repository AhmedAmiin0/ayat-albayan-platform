import type { StaffPaper } from '@ab/shared';
import type { PaperTask } from '@/features/people/staff/records/PapersCard/papers-card.types';

export interface PaperRowProps {
  personId: string;
  paper: StaffPaper;
  /** A newer paper took its place, so how it stands says nothing any more. */
  isReplaced?: boolean;
  onTask: (task: PaperTask) => void;
}
