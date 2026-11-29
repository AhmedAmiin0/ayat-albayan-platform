import type { TabOption } from '@ab/web-kit';
import type { AssistantRow } from '@ab/client-core';
import type { StatementCan } from '@/features/people/assistants/statements/StatementActions';
import type { AssistantDetailTab } from '@/features/people/assistants/AssistantDetailPage/detail-tab.schemas';

export interface AssistantViewProps {
  /** Undefined when the loaded list has no such assistant. */
  assistant: AssistantRow | undefined;
  can: StatementCan;
  tabs: TabOption<AssistantDetailTab>[];
  tab: AssistantDetailTab;
  onTab: (tab: AssistantDetailTab) => void;
}
