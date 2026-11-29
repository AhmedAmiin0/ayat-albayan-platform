import type { GoogleStatusView } from '@ab/catalog';
import type { GoogleTab } from '@/features/platform/google-sync/GoogleSection/google-tab.schemas';

export interface GooglePanelProps {
  tab: GoogleTab;
  status: GoogleStatusView;
  onNote: (message: string) => void;
}
