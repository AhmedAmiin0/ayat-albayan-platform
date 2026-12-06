import { fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { ExpenseDialog } from '@/features/finance/expenses/ExpenseDialog';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('write'));

function renderDialog(onSaved = vi.fn()) {
  mockApi.onRead(async () => []);
  renderWithClient(<ExpenseDialog month="2026-10" expense={null} onClose={vi.fn()} onSaved={onSaved} />);
  return screen.getByRole('button', { name: t.common.save });
}

function errorOf(input: HTMLElement) {
  const describedBy = input.getAttribute('aria-describedby') ?? '';
  return document.getElementById(describedBy.split(' ').at(-1) ?? '')?.textContent;
}

it('shows a badly written amount under the amount and sends nothing', async () => {
  const save = renderDialog();
  const amount = screen.getByLabelText(t.expenses.amount);
  fireEvent.change(amount, { target: { value: '0' } });
  fireEvent.click(save);
  await vi.waitFor(() => expect(amount.getAttribute('aria-invalid')).toBe('true'));
  expect(errorOf(amount)).toBe(t.payments.mobile.amountInvalid);
  expect(mockApi.writes()).toHaveLength(0);
});

it("shows the server's refusal on the form line and keeps the dialog open", async () => {
  mockApi.onWrite(() => {
    throw new ApiError(422, { code: 'invalid_category' });
  });
  const onSaved = vi.fn();
  const save = renderDialog(onSaved);
  fireEvent.change(screen.getByLabelText(t.expenses.amount), { target: { value: '50' } });
  fireEvent.click(save);
  expect((await screen.findByRole('alert')).textContent).toBe(t.finance.error.invalid_category);
  expect(onSaved).not.toHaveBeenCalled();
});

it('sends the trimmed vendor and the amount read from Arabic digits, then reports saved', async () => {
  mockApi.onWrite(() => ({}));
  const onSaved = vi.fn();
  const save = renderDialog(onSaved);
  fireEvent.change(screen.getByLabelText(t.expenses.amount), { target: { value: '٥٠' } });
  fireEvent.change(screen.getByLabelText(t.finance.vendor), { target: { value: ' متجر ' } });
  fireEvent.click(save);
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalled());
  expect(mockApi.writes()[0]?.body).toMatchObject({ amount: 50, vendor: 'متجر' });
});
