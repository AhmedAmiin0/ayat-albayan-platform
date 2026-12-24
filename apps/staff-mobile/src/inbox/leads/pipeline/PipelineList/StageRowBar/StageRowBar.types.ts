import type { FilterPill } from '@ab/mobile-kit';

export interface StageRowBarProps<V extends string> {
  pills: FilterPill<V>[];
  stage: V;
  onStage: (stage: V) => void;
  /** the owner button (lead statuses) or the pipeline button (deals); null for none. */
  ownerLabel: string | null;
  onOwner: () => void;
}
