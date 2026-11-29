import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { useState } from 'react';
import { vi } from 'vitest';
import type { MockCall } from '@ab/testing/mock-call';
import { parseSubscriptionsSearch, type SubscriptionsUrlSearch } from './search';
import { SubscriptionsPage } from './SubscriptionsPage';
import { route } from './tasks-fixture';

/** The route: the URL search in state, each patch re-validated. */
function Harness({ onChange }: { onChange: (patch: Record<string, unknown>) => void }) {
  const [search, setSearch] = useState<SubscriptionsUrlSearch>({ page: 2 });
  const onSearch = (patch: Record<string, unknown>) => {
    onChange(patch);
    setSearch((s) => parseSubscriptionsSearch({ ...s, ...patch }));
  };
  return <SubscriptionsPage search={search} onSearch={onSearch} onOpenStudent={vi.fn()} />;
}

export function renderPage(mockApi: MockCall) {
  mockApi.onRead(({ path }) => route(path));
  const onChange = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Harness onChange={onChange} />
    </QueryClientProvider>,
  );
  return { onChange };
}
