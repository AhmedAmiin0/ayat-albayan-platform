import type { GoogleTab } from './google-tab.schemas';

export interface GoogleSectionProps {
  tab: GoogleTab;
  onTab: (tab: GoogleTab) => void;
  onNote: (message: string) => void;
}
