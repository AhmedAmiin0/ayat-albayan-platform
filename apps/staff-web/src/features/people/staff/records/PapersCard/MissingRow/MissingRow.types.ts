import type { PaperKindRef } from '@ab/shared';
import type { PaperTask } from '@/features/people/staff/records/PapersCard/papers-card.types';

export interface MissingRowProps {
  kind: PaperKindRef;
  onTask: (task: PaperTask) => void;
}
