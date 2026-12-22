import { createFileRoute } from '@tanstack/react-router';
import { parsePipelineSearch, PipelinePage } from '@/features/sales/pipeline';

/** /sales/pipeline: its tab, stage, owner and walked pages live in the URL search. */
export const Route = createFileRoute('/sales/pipeline/')({
  validateSearch: parsePipelineSearch,
  component: SalesPipelineRoute,
});

function SalesPipelineRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <PipelinePage
      base="sales"
      search={search}
      onSearch={(next) => void navigate({ search: next })}
    />
  );
}
