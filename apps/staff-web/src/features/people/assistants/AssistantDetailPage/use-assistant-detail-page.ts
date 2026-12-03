import { useQuery } from '@tanstack/react-query';
import { assistantsQuery } from '@/features/people/assistants/api';
import { useStatementCan } from '@/features/people/assistants/statements/use-statement-can';
import type { AssistantDetailPageProps } from './AssistantDetailPage.types';
import { assistantDetailTabs } from './detail-tabs';

export function useAssistantDetailPage({ assistantId }: AssistantDetailPageProps) {
  const list = useQuery(assistantsQuery);
  return {
    list,
    can: useStatementCan(),
    assistant: list.data?.find((a) => a.id === assistantId),
    tabs: assistantDetailTabs(),
  };
}
