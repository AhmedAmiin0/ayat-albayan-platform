import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { fakePricingApi } from '@/features/finance/pricing/fake-pricing-api';
import { PricingPage, type PricingTab } from '@/features/finance/pricing/PricingPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

function renderPage(tab: PricingTab = 'calculator') {
  mockApi.onRead(({ path }) => Promise.resolve(fakePricingApi(path)));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PricingPage tab={tab} onTab={vi.fn()} />
    </QueryClientProvider>,
  );
}

const copyButton = () => screen.getByRole('button', { name: t.pricing.cta });
const live = () => document.querySelector('[aria-live="polite"]');

describe('PricingPage: free discount, stale offers, announcements (docs/08 §3)', () => {
  it('takes any discount in the site’s free field (12.5 %)', async () => {
    renderPage();
    const field = screen.getByRole('spinbutton', { name: t.pricing.steps.discount });
    fireEvent.change(field, { target: { value: '12.5' } });
    await waitFor(() =>
      expect(mockApi.reads()).toContainEqual({
        method: 'GET',
        path: '/pricing/quote?country=SA&duration=45&tier=standard&students=1&discount=12.5',
      }),
    );
    expect(await screen.findByText(t.pricing.afterDiscount)).toBeTruthy();
  });

  it('opens «عدد مخصوص» on 10 lessons, as the site does', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: t.pricing.customLabel }));
    await waitFor(() =>
      expect(mockApi.reads()).toContainEqual({
        method: 'GET',
        path: '/pricing/quote?country=SA&duration=45&count=10&students=1&discount=0',
      }),
    );
  });

  it('disables the offer until the new choice is priced, then announces the price', async () => {
    renderPage();
    await waitFor(() => expect(live()?.textContent).toContain('180\u00A0ر.س'));
    expect(copyButton()).toHaveProperty('disabled', false);
    fireEvent.click(screen.getByRole('button', { name: t.pricing.countries.KW }));
    // Debouncing: the card still shows the SAR price, so it cannot be copied or sent.
    expect(copyButton()).toHaveProperty('disabled', true);
    expect(live()?.textContent).toBe('');
    await waitFor(() => expect(live()?.textContent).toContain('18\u00A0د.ك'));
    expect(copyButton()).toHaveProperty('disabled', false);
  });
});
