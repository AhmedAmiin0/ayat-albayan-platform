import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { ConfirmDialog } from '@/features/finance/payments/record/ConfirmDialog';

const base = {
  title: t.finance.voidPayment,
  confirmLabel: t.common.confirm,
  pending: false,
  error: null,
  onClose: vi.fn(),
};

function errorOf(input: HTMLElement) {
  const describedBy = input.getAttribute('aria-describedby') ?? '';
  return document.getElementById(describedBy.split(' ').at(-1) ?? '')?.textContent;
}

it('shows a short reason under the reason field and confirms nothing', async () => {
  const onConfirm = vi.fn();
  render(<ConfirmDialog {...base} withReason onConfirm={onConfirm} />);
  const reason = screen.getByLabelText(t.finance.reason);
  fireEvent.change(reason, { target: { value: ' أب ' } });
  fireEvent.click(screen.getByRole('button', { name: t.common.confirm }));
  await waitFor(() => expect(reason.getAttribute('aria-invalid')).toBe('true'));
  expect(errorOf(reason)).toBe(t.finance.reasonRequired);
  expect(onConfirm).not.toHaveBeenCalled();
});

it('confirms the trimmed reason', async () => {
  const onConfirm = vi.fn();
  render(<ConfirmDialog {...base} withReason onConfirm={onConfirm} />);
  fireEvent.change(screen.getByLabelText(t.finance.reason), { target: { value: ' دفعة مكررة ' } });
  fireEvent.click(screen.getByRole('button', { name: t.common.confirm }));
  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith('دفعة مكررة'));
});

it('confirms without a reason when none is asked', async () => {
  const onConfirm = vi.fn();
  render(<ConfirmDialog {...base} onConfirm={onConfirm} />);
  fireEvent.click(screen.getByRole('button', { name: t.common.confirm }));
  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith(''));
});

it("shows the server's refusal on the form line", () => {
  render(
    <ConfirmDialog
      {...base}
      withReason
      error={t.finance.error.already_voided}
      onConfirm={vi.fn()}
    />,
  );
  expect(screen.getByRole('alert').textContent).toBe(t.finance.error.already_voided);
});

it('keeps confirm off while the caller sends', () => {
  render(<ConfirmDialog {...base} pending onConfirm={vi.fn()} />);
  expect(screen.getByRole('button', { name: t.common.confirm }).hasAttribute('disabled')).toBe(
    true,
  );
});
