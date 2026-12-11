import { daysBefore } from '@ab/shared';
import { riyadhToday } from '@ab/time';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { EditStartDateDialog } from '@/features/finance/subscriptions/start-date/EditStartDateDialog';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('write'));
const e = t.salesMoney.startDateEdit;
const FROM = daysBefore(riyadhToday(), 40);

function renderDialog() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <EditStartDateDialog
        pkg={{ id: 'sub-1', starts_on: FROM }}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    </QueryClientProvider>,
  );
  return screen.getByLabelText(e.label);
}

const save = () => screen.getByRole<HTMLButtonElement>('button', { name: e.save });

it('keeps save off for a cleared day, so nothing is sent', () => {
  fireEvent.change(renderDialog(), { target: { value: '' } });
  expect(save().disabled).toBe(true);
  fireEvent.click(save());
  expect(mockApi.writes()).toEqual([]);
});

it('shows a server issue on the day under the field', async () => {
  mockApi.onWrite(() =>
    Promise.reject(
      new ApiError(400, {
        message: 'validation_failed',
        code: 'validation_failed',
        issues: [{ path: 'startsOn', message: 'start_date_too_old' }],
      }),
    ),
  );
  const input = renderDialog();
  fireEvent.change(input, { target: { value: daysBefore(riyadhToday(), 20) } });
  fireEvent.click(save());
  await waitFor(() => expect(input.getAttribute('aria-invalid')).toBe('true'));
  expect(screen.getByText(e.errors.start_date_too_old)).toBeTruthy();
});

it('shows a refusal and no answer on the form line', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'already_cancelled' })));
  fireEvent.change(renderDialog(), { target: { value: daysBefore(riyadhToday(), 20) } });
  fireEvent.click(save());
  expect((await screen.findByRole('alert')).textContent).toBe(e.errors.already_cancelled);
});
