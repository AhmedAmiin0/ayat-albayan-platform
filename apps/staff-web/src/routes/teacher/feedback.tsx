import { createFileRoute } from '@tanstack/react-router';
import { MY_FEEDBACK_LIST_KEYS } from '@/features/teaching/feedback';
import { MyFeedback, TeacherPageGate } from '@/features/teaching/teacher';
import { parseServerListSearch } from '@/lib/list/server-list-search';

export const Route = createFileRoute('/teacher/feedback')({
  validateSearch: (s: Record<string, unknown>) => parseServerListSearch(s, MY_FEEDBACK_LIST_KEYS),
  component: MyFeedbackRoute,
});

function MyFeedbackRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <TeacherPageGate page="feedback">
      <MyFeedback
        search={search}
        onSearch={(patch) => void navigate({ search: (prev) => ({ ...prev, ...patch }) })}
      />
    </TeacherPageGate>
  );
}
