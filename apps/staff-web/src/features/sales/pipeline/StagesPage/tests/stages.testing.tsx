import type { Permission } from '@ab/catalog';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import type { PipelinesView } from '@ab/shared';
import type { MockCall } from '@ab/testing/mock-call';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { meQuery, publicConfigQuery, type Me } from '@ab/web-kit';
import { StagesPage } from '@/features/sales/pipeline/StagesPage';

// Tests only: the stages page with /auth/me and the public settings answered.

export const MANAGER: Permission[] = ['pipeline.read', 'pipeline.manage'];

interface Show {
  api: MockCall;
  view: PipelinesView;
  keys?: Permission[];
  on?: boolean;
}

export function showStages({ api, view, keys = MANAGER, on = true }: Show) {
  api.answer('GET', '/crm/pipelines', view);
  const me: Me = {
    id: 'a1000000-0000-4000-8000-000000000001',
    email: null,
    role: 'admin',
    permissions: keys,
  };
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  client.setQueryData(meQuery.queryKey, me);
  client.setQueryData(publicConfigQuery.queryKey, {
    ...PUBLIC_SETTING_DEFAULTS,
    crm_pipeline_enabled: on,
    custom: {},
  });
  render(
    <QueryClientProvider client={client}>
      <StagesPage />
    </QueryClientProvider>,
  );
}
