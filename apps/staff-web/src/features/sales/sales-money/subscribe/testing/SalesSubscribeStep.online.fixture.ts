import { fireEvent, screen } from '@testing-library/react';
import { expect, type Mock, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { SALES_QUOTE } from '@/features/sales/sales-money/sales-money-fixture';

const P = t.paymentLinks;
export const TRIAL = '7a000000-0000-4000-8000-000000000001';
export const TEACHERS = [{ id: TRIAL, name: 'أبرار' }];
export const ref = P.referencePrice
  .replace('{amount}', String(SALES_QUOTE.afterDiscount))
  .replace('{currency}', 'ر.س');
export const amountBox = () =>
  screen.getByRole<HTMLInputElement>('spinbutton', {
    name: P.agreedAmount.replace('{currency}', 'ر.س'),
  });
export const postedTo = (apiSend: Mock, path: string) =>
  apiSend.mock.calls.filter(([, p]) => p === path).map((c) => c[2] as Record<string, unknown>);

export const customOn = () => fireEvent.click(screen.getByRole('button', { name: P.customAmount }));

export async function create() {
  const button = screen.getByRole<HTMLButtonElement>('button', { name: P.create });
  await vi.waitFor(() => expect(button.disabled).toBe(false));
  fireEvent.click(button);
}
