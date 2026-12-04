import { createFileRoute } from '@tanstack/react-router';
import {
  FeedbackPage,
  feedbackTabSearch,
  feedbackTabSearchOf,
} from '@/features/teaching/feedback/FeedbackPage';
import { FEEDBACK_LIST_KEYS } from '@/features/teaching/feedback/search';
import { parseServerListSearch } from '@/lib/list/server-list-search';

/** `?tab=` picks the responses table or the per-teacher averages. */
export const Route = createFileRoute('/admin/(ops)/feedback')({
  validateSearch: (s: Record<string, unknown>) => ({
    ...parseServerListSearch(s, FEEDBACK_LIST_KEYS),
    ...feedbackTabSearch.parse(s),
  }),
  component: FeedbackRoute,
});

function FeedbackRoute() {
  const { tab, ...search } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <FeedbackPage
      search={search}
      onSearch={(patch) => void navigate({ search: (prev) => ({ ...prev, ...patch }) })}
      tab={tab ?? 'responses'}
      onTab={(next) =>
        void navigate({ search: (prev) => ({ ...prev, ...feedbackTabSearchOf(next) }) })
      }
    />
  );
}
