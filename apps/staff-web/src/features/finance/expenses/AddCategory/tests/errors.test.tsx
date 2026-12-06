import { fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { AddCategory } from '@/features/finance/expenses/AddCategory';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('write'));

function openForm(onAdded = vi.fn()) {
  renderWithClient(<AddCategory onAdded={onAdded} />);
  fireEvent.click(screen.getByRole('button', { name: t.finance.addCategory }));
  fireEvent.change(screen.getByLabelText(t.finance.categoryName), { target: { value: ' سفر ' } });
  fireEvent.change(screen.getByLabelText(t.finance.categoryKey), { target: { value: ' Travel ' } });
  return screen.getByRole('button', { name: t.common.add });
}

it('keeps add off until both the name and the key are written', () => {
  renderWithClient(<AddCategory onAdded={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: t.finance.addCategory }));
  const add = screen.getByRole('button', { name: t.common.add });
  expect(add.hasAttribute('disabled')).toBe(true);
  fireEvent.change(screen.getByLabelText(t.finance.categoryName), { target: { value: 'سفر' } });
  expect(add.hasAttribute('disabled')).toBe(true);
});

it('sends the trimmed name and the lower-case key, then hands the key back', async () => {
  mockApi.onWrite(() => ({ key: 'travel', label_ar: 'سفر', label_en: null, active: true }));
  const onAdded = vi.fn();
  fireEvent.click(openForm(onAdded));
  await vi.waitFor(() => expect(onAdded).toHaveBeenCalledWith('travel'));
  expect(mockApi.writes()[0]?.body).toEqual({ key: 'travel', labelAr: 'سفر' });
});

it("shows the server's refusal below the fields", async () => {
  mockApi.onWrite(() => {
    throw new ApiError(409, { code: 'category_exists' });
  });
  fireEvent.click(openForm());
  expect((await screen.findByRole('alert')).textContent).toBe(t.finance.error.category_exists);
});
