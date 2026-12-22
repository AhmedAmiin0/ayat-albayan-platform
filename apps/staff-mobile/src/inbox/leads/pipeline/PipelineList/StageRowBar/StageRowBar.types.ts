import type { LeadStatus } from '@ab/catalog';
import type { FilterPill } from '@ab/mobile-kit';

export interface StageRowBarProps {
  pills: FilterPill<LeadStatus>[];
  stage: LeadStatus;
  onStage: (stage: LeadStatus) => void;
  /** the owner button; null while nobody can assign (no filter then). */
  ownerLabel: string | null;
  onOwner: () => void;
}
