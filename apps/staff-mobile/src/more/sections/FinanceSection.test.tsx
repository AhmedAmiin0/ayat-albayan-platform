import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { FinanceSection } from './FinanceSection';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

test('«الحسابات» has a titled section with the money screens and prices, each opening its route', async () => {
  await render(<FinanceSection />);
  expect(screen.getByRole('header', { name: t.mobileFinance.section })).toBeTruthy();
  const rows = [
    [t.mobileFinance.rows.summary, '/more/finance/summary'],
    [t.mobileFinance.rows.payouts, '/more/finance/payouts'],
    [t.mobileFinance.rows.expenses, '/more/finance/expenses'],
    [t.mobileFinance.rows.invoices, '/more/finance/invoices'],
    [t.mobilePriceLists.row, '/more/finance/prices'],
  ] as const;
  for (const [name, href] of rows) {
    await fireEvent.press(screen.getByRole('button', { name }));
    expect(router.push).toHaveBeenLastCalledWith(href);
  }
});

test('«الأسعار» shows only to a role holding pricing.manage', async () => {
  await render(<FinanceSection can={(p) => p === 'pricing.manage'} />);
  expect(screen.getByRole('button', { name: t.mobilePriceLists.row })).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.mobileFinance.rows.payouts })).toBeNull();
});
