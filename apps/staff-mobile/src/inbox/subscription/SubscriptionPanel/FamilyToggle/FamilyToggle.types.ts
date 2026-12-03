import type { FamilySummary } from '@/inbox/subscription/subscription-summary';
import type { badgeChip } from '@/inbox/subscription/subscription-words';

export interface FamilyToggleProps {
  chip: ReturnType<typeof badgeChip>;
  summary: FamilySummary;
  open: boolean;
  onToggle: () => void;
}
