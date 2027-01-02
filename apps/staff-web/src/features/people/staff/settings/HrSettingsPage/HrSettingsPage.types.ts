import type { ReactNode } from 'react';
import type { HrTab } from '@/features/people/staff/settings/hr-tabs.schemas';

export interface HrSettingsPageProps {
  /** The way back to the settings and the title: the settings' own head, given by the route. */
  head: ReactNode;
  tab: HrTab;
  onTab: (tab: HrTab) => void;
}
