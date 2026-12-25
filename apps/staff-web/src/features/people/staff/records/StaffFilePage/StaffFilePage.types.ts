import type { StaffFileTab } from './staff-file-tabs.schemas';

export interface StaffFilePageProps {
  id: string;
  tab: StaffFileTab;
  onTab: (tab: StaffFileTab) => void;
}
