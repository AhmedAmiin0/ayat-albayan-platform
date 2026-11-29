import { createFileRoute } from '@tanstack/react-router';
import { FEEDBACK_LIST_KEYS, FeedbackPage } from '@/features/teaching/feedback';
import { parseServerListSearch } from '@/lib/list/server-list-search';

export const Route = createFileRoute('/admin/(ops)/feedback')({
  validateSearch: (s: Record<string, unknown>) => parseServerListSearch(s, FEEDBACK_LIST_KEYS),
  component: FeedbackRoute,
});

function FeedbackRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <FeedbackPage
      search={search}
      onSearch={(patch) => void navigate({ search: (prev) => ({ ...prev, ...patch }) })}
    />
  );
}
