import type { Permission } from '@ab/catalog';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { meQuery, publicConfigQuery, type Me } from '@ab/web-kit';
import type { PipelineBase, PipelineSearch } from '@/features/sales/pipeline/api';
import { PipelinePage } from '@/features/sales/pipeline/PipelinePage';

// Tests only: the pipeline page with /auth/me and the public settings answered, the section on
// unless `on` is false, and the route's search held in state as the router holds it.

const ME = 'a1000000-0000-4000-8000-000000000001';

export const ADMIN_KEYS: Permission[] = ['pipeline.read', 'pipeline.move', 'inbox.read'];

interface PipelineRender {
  keys?: Permission[];
  on?: boolean;
  base?: PipelineBase;
  search?: PipelineSearch;
  onSearch?: (next: PipelineSearch) => void;
  /** Another tree to render with the same answers, e.g. the page under a real router. */
  page?: ReactNode;
}

function Host(props: Required<Pick<PipelineRender, 'base'>> & PipelineRender) {
  const [search, setSearch] = useState<PipelineSearch>(props.search ?? {});
  const change = (next: PipelineSearch) => {
    setSearch(next);
    props.onSearch?.(next);
  };
  return <PipelinePage base={props.base} search={search} onSearch={change} />;
}

export function renderPipeline(options: PipelineRender = {}) {
  const { keys = ADMIN_KEYS, on = true, base = 'admin' } = options;
  const me: Me = { id: ME, email: null, role: base, permissions: keys };
  const client = new QueryClient();
  client.setDefaultOptions({ queries: { retry: false }, mutations: { retry: false } });
  client.setQueryData(meQuery.queryKey, me);
  client.setQueryData(publicConfigQuery.queryKey, {
    ...PUBLIC_SETTING_DEFAULTS,
    crm_pipeline_enabled: on,
    custom: {},
  });
  render(
    <QueryClientProvider client={client}>
      {options.page ?? <Host {...options} base={base} />}
    </QueryClientProvider>,
  );
  return client;
}
