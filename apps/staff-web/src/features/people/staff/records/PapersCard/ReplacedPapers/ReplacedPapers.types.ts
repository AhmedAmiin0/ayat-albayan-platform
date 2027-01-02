import type { StaffPaper } from '@ab/shared';
import type { PaperTask } from '@/features/people/staff/records/PapersCard/papers-card.types';

export interface ReplacedPapersProps {
  personId: string;
  papers: readonly StaffPaper[];
  onTask: (task: PaperTask) => void;
}
