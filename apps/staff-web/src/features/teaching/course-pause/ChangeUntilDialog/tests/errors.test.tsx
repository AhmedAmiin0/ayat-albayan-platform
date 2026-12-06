import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { ChangeUntilDialog } from '@/features/teaching/course-pause/ChangeUntilDialog';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('write'));
const words = t.coursePause;
const PAUSE = { from_date: '2030-03-10', until_date: '2030-03-20' };

function renderDialog() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ChangeUntilDialog studentId="s-1" pause={PAUSE} onClose={vi.fn()} onDone={vi.fn()} />
    </QueryClientProvider>,
  );
  return screen.getByLabelText(words.until);
}

const save = () => screen.getByRole('button', { name: words.save });

it('shows an end before the start under the field as it is typed and keeps save off', () => {
  const until = renderDialog();
  fireEvent.change(until, { target: { value: '2030-03-01' } });
  expect(until.getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByText(words.errors.invalid_range)).toBeTruthy();
  expect(save().hasAttribute('disabled')).toBe(true);
  fireEvent.change(until, { target: { value: '2030-03-12' } });
  expect(save().hasAttribute('disabled')).toBe(false);
});

it.each([
  ['its own word', new ApiError(409, { code: 'pause_not_open' }), words.errors.pause_not_open],
  ['the generic line', new TypeError('Failed to fetch'), words.errors.generic],
])('shows a refusal on the form line with %s', async (_case, error, text) => {
  mockApi.onWrite(() => Promise.reject(error));
  fireEvent.change(renderDialog(), { target: { value: '2030-03-25' } });
  fireEvent.click(save());
  await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(text));
});
