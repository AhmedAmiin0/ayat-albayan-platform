import type { PaperKindRef } from '@ab/shared';
import type { PaperTask } from '@/features/people/staff/records/PapersCard/papers-card.types';

export interface MissingRowProps {
  kind: PaperKindRef;
  /** False for the paper of a contract when the contracts themselves may not be seen. */
  canAdd: boolean;
  onTask: (task: PaperTask) => void;
}
