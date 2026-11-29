import { t, type TabOption } from '@ab/web-kit';
import type { AssistantDetailTab } from './detail-tab.schemas';

export const ASSISTANT_DETAIL_TABS_ID = 'assistant';

export const assistantDetailTabs = (): TabOption<AssistantDetailTab>[] => [
  { value: 'terms', label: t.assistants.tabs.terms },
  { value: 'commissions', label: t.assistants.tabs.commissions },
  { value: 'statements', label: t.assistants.tabs.statements },
];

/** The route's search for a tab: the default tab leaves `?tab=` out. */
export const assistantDetailSearchOf = (tab: AssistantDetailTab) => ({
  tab: tab === 'terms' ? undefined : tab,
});
