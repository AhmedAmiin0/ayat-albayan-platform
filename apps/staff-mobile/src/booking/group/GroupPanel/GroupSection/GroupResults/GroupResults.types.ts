import type { GroupSectionProps } from '@/booking/group/GroupPanel/GroupSection/GroupSection.types';

export interface GroupResultsProps extends Omit<GroupSectionProps, 'onRemove'> {
  /** Trimmed and never empty: the parent mounts this only once a search is typed. */
  search: string;
  /** Shows a found member with this word instead of leaving it out (a booked lesson). */
  already?: string;
}
