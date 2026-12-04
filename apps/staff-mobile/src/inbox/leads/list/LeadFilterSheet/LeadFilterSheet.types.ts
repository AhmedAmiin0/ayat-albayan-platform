import type { LeadFilters } from '@/inbox/leads/list/lead-filters';

export interface SheetPerson {
  id: string;
  name: string;
}

export interface LeadFilterSheetProps {
  visible: boolean;
  filters: LeadFilters;
  /** Empty when the role cannot list salespeople. */
  people: readonly SheetPerson[];
  assign: boolean;
  total: number | undefined;
  onChange: (next: LeadFilters) => void;
  onClose: () => void;
}
