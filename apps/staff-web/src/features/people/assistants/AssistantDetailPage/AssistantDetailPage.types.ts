import type { AssistantDetailTab } from './detail-tab.schemas';

export interface AssistantDetailPageProps {
  assistantId: string;
  tab: AssistantDetailTab;
  onTab: (tab: AssistantDetailTab) => void;
}
