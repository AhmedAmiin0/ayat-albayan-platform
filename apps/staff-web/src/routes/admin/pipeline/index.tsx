import { createFileRoute } from '@tanstack/react-router';
import { parsePipelineSearch, PipelinePage } from '@/features/sales/pipeline';

/** /admin/pipeline: its tab, stage, owner and walked pages live in the URL search. */
export const Route = createFileRoute('/admin/pipeline/')({
  validateSearch: parsePipelineSearch,
  component: AdminPipelineRoute,
});

function AdminPipelineRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <PipelinePage
      base="admin"
      search={search}
      onSearch={(next) => void navigate({ search: next })}
    />
  );
}
