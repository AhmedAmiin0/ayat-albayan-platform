import type { StaffPaper } from '@ab/shared';
import type { PaperTask } from '@/features/people/staff/records/PapersCard/papers-card.types';

export interface PaperRowProps {
  personId: string;
  paper: StaffPaper;
  onTask: (task: PaperTask) => void;
}
