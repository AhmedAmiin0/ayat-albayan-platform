import type { HrSettingsView } from '@ab/shared';
import type { HrTab } from '@/features/people/staff/settings/hr-tabs.schemas';

export interface SettingsTabsProps {
  settings: HrSettingsView;
  tab: HrTab;
  onTab: (tab: HrTab) => void;
}
