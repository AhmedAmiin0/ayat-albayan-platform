import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { fakePricingApi } from '@/features/finance/pricing/fake-pricing-api';
import {
  PricingPage,
  pricingTabSearch,
  pricingTabSearchOf,
  type PricingTab,
} from '@/features/finance/pricing/PricingPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

function open(tab: PricingTab) {
  mockApi.onRead(({ path }) => Promise.resolve(fakePricingApi(path)));
  const onTab = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PricingPage tab={tab} onTab={onTab} />
    </QueryClientProvider>,
  );
  return { onTab };
}

describe('PricingPage tabs: the calculator and every plan apart (docs/66 UX-R2-90)', () => {
  afterEach(() => mockApi.reset('read'));

  it('the calculator tab shows the quote and no plans table', async () => {
    open('calculator');
    expect(await screen.findByRole('figure', { name: t.pricing.packagePrice })).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('the prices tab shows the plans table and no calculator', async () => {
    open('prices');
    expect(await screen.findByRole('table')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: t.pricing.resultTitle })).toBeNull();
  });

  it('a tab press goes to the route', async () => {
    const { onTab } = open('calculator');
    fireEvent.click(await screen.findByRole('tab', { name: t.pricing.tabs.prices }));
    expect(onTab).toHaveBeenCalledWith('prices');
  });

  it('?tab= keeps a known tab, drops an unknown one and leaves the default out', () => {
    expect(pricingTabSearch.parse({ tab: 'prices' })).toEqual({ tab: 'prices' });
    expect(pricingTabSearch.parse({ tab: 'x' })).toEqual({ tab: undefined });
    expect(pricingTabSearchOf('calculator')).toEqual({ tab: undefined });
  });
});
