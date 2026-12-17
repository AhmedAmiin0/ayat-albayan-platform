import { routes } from '@/test/app-routes';

test('the finance screens are registered routes of the admin tree', () => {
  for (const name of ['payouts', 'expenses', 'invoices', 'summary', 'prices']) {
    expect(typeof routes[`(tabs)/more/finance/${name}` as keyof typeof routes]).toBe('function');
  }
});
