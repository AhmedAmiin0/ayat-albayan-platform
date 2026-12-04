import { moneyTabs } from './money-tabs';

const labels = { payments: 'P', invoices: 'I' };
const allow = (granted: string[]) => (permission: string) => granted.includes(permission);

test('moneyTabs: both permissions give both tabs and keep the picked one', () => {
  const { tabs, shownFor } = moneyTabs(allow(['payments.read', 'invoices.read']), labels);
  expect(tabs).toEqual([
    { value: 'payments', label: 'P' },
    { value: 'invoices', label: 'I' },
  ]);
  expect(shownFor('invoices')).toBe('invoices');
});

test('moneyTabs: a picked tab the viewer cannot read falls back to the first allowed', () => {
  const { tabs, shownFor } = moneyTabs(allow(['invoices.read']), labels);
  expect(tabs).toEqual([{ value: 'invoices', label: 'I' }]);
  expect(shownFor('payments')).toBe('invoices');
});

test('moneyTabs: no permission gives no tab', () => {
  const { tabs, shownFor } = moneyTabs(allow([]), labels);
  expect(tabs).toEqual([]);
  expect(shownFor('payments')).toBeUndefined();
});
