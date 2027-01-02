import type { StaffFile, StaffPapers } from '@ab/shared';
import type { PaperTask } from '@/features/people/staff/records/PapersCard/papers-card.types';

export interface PaperTasksProps {
  person: StaffFile;
  list: StaffPapers;
  task: PaperTask | null;
  onClose: () => void;
}
