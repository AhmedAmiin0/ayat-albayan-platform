import type { SalesFamilyStudent } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { QueryClient } from '@tanstack/react-query';
import { fireEvent } from '@testing-library/react';
import { currencySymbol } from '@/features/finance/subscriptions';
import type { MoneyForm } from '@/features/sales/sales-money/testing/money-forms';
import { SALES_QUOTE } from '@/features/sales/sales-money/sales-money-fixture';
import { openChat, openForm } from '@/features/sales/sales-money/testing/sales-chat.render';

const currency = currencySymbol(SALES_QUOTE.currency);
const OWN_PRICE = t.subscriptions.customPrice.label.replace('{currency}', currency);

/** A form that sells a package, opened from the family's chat in the app of `client`. */
export async function openSale(client: QueryClient, form: MoneyForm) {
  const view = await openChat(client);
  const entry = openForm(form);
  const select = (name: string) => entry.dialog.getByRole<HTMLSelectElement>('combobox', { name });
  const choose = (name: string, value: string) =>
    fireEvent.change(select(name), { target: { value } });
  return {
    ...entry,
    leave: view.unmount,
    child: () => select(t.salesMoney.pickChild),
    pick: ({ id }: SalesFamilyStudent) => choose(t.salesMoney.pickChild, id),
    minutes: () => select(t.subscriptions.duration).value,
    ofMinutes: (minutes: string) => choose(t.subscriptions.duration, minutes),
    /** One of the choices that lie side by side: a discount, the own price. */
    tap: (name: string) => fireEvent.click(entry.dialog.getByRole('button', { name })),
    ownPrice: (value: string) =>
      fireEvent.change(entry.dialog.getByLabelText(OWN_PRICE), { target: { value } }),
  };
}
