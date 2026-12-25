import { fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { moneyText } from '@/features/finance/subscriptions';
import { PayDialog } from '@/features/finance/teacher-earnings/payments/PayDialog';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('write'));

function renderDialog() {
  renderWithClient(
    <PayDialog
      teacher={{ id: 't1', name: 'معلم' }}
      selected={new Map()}
      outstanding={300}
      paid={100}
      onClose={vi.fn()}
      onSaved={vi.fn()}
    />,
  );
  return screen.getByRole('button', { name: t.earnings.confirm });
}

function errorOf(input: HTMLElement) {
  const describedBy = input.getAttribute('aria-describedby') ?? '';
  return document.getElementById(describedBy.split(' ').at(-1) ?? '')?.textContent;
}

it('shows an amount over what is owed under the amount and sends nothing', async () => {
  const pay = renderDialog();
  const amount = screen.getByLabelText(new RegExp(t.payments.amount));
  fireEvent.change(amount, { target: { value: '500' } });
  fireEvent.click(pay);
  await vi.waitFor(() => expect(amount.getAttribute('aria-invalid')).toBe('true'));
  expect(errorOf(amount)).toBe(t.earnings.overpayment.replace('{amount}', moneyText(300, 'EGP')));
  expect(mockApi.writes()).toHaveLength(0);
});

it("shows the server's refusal below the form", async () => {
  mockApi.onWrite(() => {
    throw new ApiError(409, { code: 'nothing_outstanding' });
  });
  fireEvent.click(renderDialog());
  expect((await screen.findByRole('alert')).textContent).toBe(t.earnings.error.nothing_outstanding);
});

it('says a lost reply may have paid, so a retry is safe', async () => {
  mockApi.onWrite(() => {
    throw new TypeError('fetch failed');
  });
  fireEvent.click(renderDialog());
  expect((await screen.findByRole('alert')).textContent).toBe(t.payments.mobile.offline);
});
