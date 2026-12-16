import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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

const pick = (group: string, option: string) =>
  fireEvent.click(
    within(screen.getByRole('group', { name: group })).getByRole('button', { name: option }),
  );
const price = () => screen.findByRole('figure', { name: t.pricing.packagePrice });

describe('PricingPage (docs/08)', () => {
  it('asks the API for the default quote and shows its price under the cartouche title', async () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: t.pricing.title })).toBeTruthy();
    expect((await price()).textContent).toContain('180 ر.س');
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/pricing/quote?country=SA&duration=45&tier=standard&students=1&discount=0',
    });
    // The plans are read only when their tab opens.
    expect(mockApi.reads().map((r) => r.path)).not.toContain(
      '/pricing/catalog?country=SA&duration=45',
    );
  });

  it('re-asks after a change and shows the new quote (الكويت, 3 مرات → 18 د.ك)', async () => {
    renderPage();
    await price();
    pick(t.pricing.steps.country, t.pricing.countries.KW);
    await waitFor(async () => expect((await price()).textContent).toContain('18 د.ك'));
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/pricing/quote?country=KW&duration=45&tier=standard&students=1&discount=0',
    });
  });

  it('quotes another country in USD with the rate date and the attribution link', async () => {
    renderPage();
    pick(t.pricing.steps.country, t.pricing.otherCountry);
    const links = () => screen.queryAllByRole('link', { name: t.pricing.fx.attribution });
    await waitFor(() => expect(links()).toHaveLength(1));
    for (const link of links()) {
      expect(link.getAttribute('href')).toBe('https://www.exchangerate-api.com');
    }
    expect((await price()).textContent).toContain('48 $');
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/pricing/quote?duration=45&tier=standard&students=1&discount=0',
    });
  });

  it('weekly offers 90 minutes too, opens on it at 145, and is priced at the length picked', async () => {
    renderPage();
    pick(t.pricing.steps.frequency, t.pricing.frequencies.weekly);
    const lengths = within(screen.getByRole('group', { name: t.pricing.steps.duration }));
    const ninety = lengths.getByRole('button', { name: t.pricing.durations['90'] });
    expect(lengths.getAllByRole('button')).toHaveLength(4);
    expect(ninety.getAttribute('aria-pressed')).toBe('true');
    await waitFor(async () => expect((await price()).textContent).toContain('145 ر.س'));
    pick(t.pricing.steps.duration, t.pricing.durations['45']);
    await waitFor(() => expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/pricing/quote?country=SA&duration=45&tier=weekly&students=1&discount=0',
    }));
  });

  it('leaving weekly at 90 minutes opens the next package on 45, which has no 90', async () => {
    renderPage();
    pick(t.pricing.steps.frequency, t.pricing.frequencies.weekly);
    pick(t.pricing.steps.frequency, t.pricing.frequencies.premium);
    const lengths = within(screen.getByRole('group', { name: t.pricing.steps.duration }));
    expect(lengths.queryByRole('button', { name: t.pricing.durations['90'] })).toBeNull();
    await waitFor(() => expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/pricing/quote?country=SA&duration=45&tier=premium&students=1&discount=0',
    }));
  });

  it('asks for a custom count with the stepper', async () => {
    renderPage();
    pick(t.pricing.steps.frequency, t.pricing.customLabel);
    const count = screen.getByLabelText(t.pricing.customCount, { selector: 'input' });
    fireEvent.change(count, { target: { value: '20' } });
    expect(
      await screen.findByRole('heading', { level: 3, name: t.pricing.packages.custom.name }),
    ).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/pricing/quote?country=SA&duration=45&count=20&students=1&discount=0',
    });
  });

  it('shows the discount line and the featured saving only when they apply', async () => {
    renderPage();
    pick(t.pricing.steps.frequency, t.pricing.frequencies.bulk);
    pick(t.pricing.steps.discount, t.pricing.discounts['10']);
    expect(await screen.findByText(`${t.pricing.saveLabel} 8%`)).toBeTruthy();
    expect(await screen.findByText(t.pricing.afterDiscount)).toBeTruthy();
  });

  it('lists every plan for the country and duration, then weekly at 90', async () => {
    renderPage('prices');
    const table = await screen.findByRole('table');
    // A header row, the six packages at 45 minutes, and weekly again at 90.
    expect(within(table).getAllByRole('row')).toHaveLength(8);
    expect(within(table).getAllByText(t.pricing.packages.weekly.name)).toHaveLength(2);
    expect(within(table).getByText(t.pricing.packages.premium.name)).toBeTruthy();
  });
});
