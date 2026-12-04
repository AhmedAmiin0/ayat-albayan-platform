import type { ServerListPatch, ServerListSearch } from '@/lib/list/server-list-search';
import type { FeedbackTab } from './feedback-tab.schemas';

export interface FeedbackPageProps {
  /** The route's search: page, sort and column filters (R-NFR-08). */
  search: ServerListSearch;
  onSearch: (patch: ServerListPatch) => void;
  tab: FeedbackTab;
  onTab: (tab: FeedbackTab) => void;
}
