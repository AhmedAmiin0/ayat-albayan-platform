import type { StaffFileTab } from './staff-file-tabs.schemas';

export interface StaffFilePageProps {
  id: string;
  tab: StaffFileTab;
  onTab: (tab: StaffFileTab) => void;
  /** Leaves the page of a file that was deleted; kept once it has left. */
  onRemoved: () => Promise<void>;
}
