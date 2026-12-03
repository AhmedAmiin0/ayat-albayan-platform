import { createFileRoute } from '@tanstack/react-router';
import {
  AssistantDetailPage,
  assistantDetailSearchOf,
  assistantDetailTabSearch,
} from '@/features/people/assistants/AssistantDetailPage';

/** /admin/assistants/:assistantId: terms, commissions and statements of one assistant (R-ASST-05). */
export const Route = createFileRoute('/admin/assistants/$assistantId')({
  validateSearch: (search: Record<string, unknown>) => assistantDetailTabSearch.parse(search),
  component: AssistantRoute,
});

function AssistantRoute() {
  const { assistantId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <AssistantDetailPage
      assistantId={assistantId}
      tab={search.tab ?? 'terms'}
      onTab={(tab) => void navigate({ search: assistantDetailSearchOf(tab), replace: true })}
    />
  );
}
