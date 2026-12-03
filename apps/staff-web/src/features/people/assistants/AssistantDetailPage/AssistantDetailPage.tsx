import { QueryState } from '@ab/web-kit';
import { AssistantView } from './AssistantView';
import type { AssistantDetailPageProps } from './AssistantDetailPage.types';
import { useAssistantDetailPage } from './use-assistant-detail-page';

/** /admin/assistants/:assistantId: terms, commissions and statements, one per tab (docs/66 §1). */
export function AssistantDetailPage(props: AssistantDetailPageProps) {
  const { list, can, assistant, tabs } = useAssistantDetailPage(props);
  return (
    <QueryState query={list}>
      {() => (
        <AssistantView
          assistant={assistant}
          can={can}
          tabs={tabs}
          tab={props.tab}
          onTab={props.onTab}
        />
      )}
    </QueryState>
  );
}
