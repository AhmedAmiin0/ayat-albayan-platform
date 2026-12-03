import type { AssistantDetailTab } from '@ab/client-core';

export interface AssistantDetailPageProps {
  assistantId: string;
  tab: AssistantDetailTab;
  onTab: (tab: AssistantDetailTab) => void;
}
