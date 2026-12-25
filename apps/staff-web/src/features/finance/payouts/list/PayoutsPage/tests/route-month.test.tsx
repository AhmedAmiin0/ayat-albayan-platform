import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { currentMonth, lastMonth } from '@/features/finance/payouts/api';
import { Route } from '@/routes/admin/(finance)/payouts';

vi.mock('@/features/finance/payouts/list/PayoutsPage', async (orig) => ({
  ...(await orig<object>()),
  PayoutsPage: ({ month }: { month: string }) => <output>{month}</output>,
}));

async function monthAt(search: { month?: string }): Promise<string | null> {
  vi.spyOn(Route, 'useSearch').mockReturnValue(search);
  vi.spyOn(Route, 'useNavigate').mockReturnValue(vi.fn());
  const Page = Route.options.component;
  if (!Page) throw new Error('the route draws no page');
  await Page.preload?.();
  render(<Page />);
  return (await screen.findByRole('status')).textContent;
}

afterEach(() => vi.restoreAllMocks());

describe('/admin/payouts', () => {
  it('opens on the month that ended', async () => {
    expect(await monthAt({})).toBe(lastMonth());
  });

  it('a month in the address wins', async () => {
    expect(await monthAt({ month: currentMonth() })).toBe(currentMonth());
  });
});
