import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { useState } from 'react';
import type { TranslationsUrl } from '@/features/platform/translations/translations-url.schemas';
import { TranslationsPage } from '@/features/platform/translations/TranslationsPage';

// Test-only: stands in for the route, holding `?q=&section=&page=` in state.

function Harness({
  start,
  onSearch,
}: {
  start: TranslationsUrl;
  onSearch: (s: TranslationsUrl) => void;
}) {
  const [search, setSearch] = useState(start);
  return (
    <TranslationsPage
      search={search}
      onSearch={(next) => {
        onSearch(next);
        setSearch(next);
      }}
    />
  );
}

export function renderTranslations(
  start: TranslationsUrl = {},
  onSearch = (_: TranslationsUrl) => undefined,
) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Harness start={start} onSearch={onSearch} />
    </QueryClientProvider>,
  );
}
