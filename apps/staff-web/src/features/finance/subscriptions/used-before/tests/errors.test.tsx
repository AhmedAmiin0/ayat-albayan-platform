import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { EditUsedBeforeDialog } from '@/features/finance/subscriptions/used-before/EditUsedBeforeDialog';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});
const e = t.salesMoney.usedBeforeEdit;
const STATE = { subscription_id: 'sub-1', lessons_used_before: 1, max: 6, blocked: null };

async function openDialog() {
  mockApi.onRead(() => STATE);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <EditUsedBeforeDialog subscriptionId="sub-1" onClose={vi.fn()} onSaved={vi.fn()} />
    </QueryClientProvider>,
  );
  const dialog = within(screen.getByRole('dialog'));
  await dialog.findByText(e.current.replace('{n}', '1'));
  return dialog;
}
const press = (d: Awaited<ReturnType<typeof openDialog>>, name: string, times = 1) => {
  for (let i = 0; i < times; i += 1) fireEvent.click(d.getByRole('button', { name }));
};

it('shows a change underneath on the form line, then a lowered max under the field', async () => {
  const dialog = await openDialog();
  press(dialog, t.salesMoney.usedBeforeMore, 5);
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'used_before_changed' })));
  mockApi.onRead(() => ({ ...STATE, max: 3 }));
  press(dialog, e.save);
  expect((await dialog.findByRole('alert')).textContent).toBe(e.errors.used_before_changed);
  await waitFor(() => expect(mockApi.reads().length).toBeGreaterThan(1));
  press(dialog, e.save);
  expect(await dialog.findByText(e.errors.used_before_too_many)).toBeTruthy();
  expect(mockApi.writes()).toHaveLength(1);
});
