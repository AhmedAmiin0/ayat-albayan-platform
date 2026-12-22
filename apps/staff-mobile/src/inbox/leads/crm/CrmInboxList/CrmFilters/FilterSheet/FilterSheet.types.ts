import type { CrmFiltersProps, ListSettingsView } from '@/inbox/leads/crm/CrmInboxList/CrmFilters/CrmFilters.types';

export interface FilterSheetView {
  filters: CrmFiltersProps;
  /** The channel pills: only over the gated tabs, never today's list. */
  channels: boolean;
  settings: ListSettingsView;
}

export interface FilterSheetProps {
  open: boolean;
  onClose: () => void;
  view: FilterSheetView;
}
