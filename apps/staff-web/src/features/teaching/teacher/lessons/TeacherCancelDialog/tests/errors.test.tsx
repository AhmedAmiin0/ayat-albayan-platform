import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { TeacherCancelDialog } from '@/features/teaching/teacher/lessons/TeacherCancelDialog';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('write'));
const w = t.teacherBoard;

function renderDialog() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TeacherCancelDialog
        lessonId="l-1"
        canPropose={false}
        onPropose={vi.fn()}
        onClose={vi.fn()}
        onDone={vi.fn()}
      />
    </QueryClientProvider>,
  );
  return screen.getByLabelText(new RegExp(w.reason));
}

const cancel = () => fireEvent.click(screen.getByRole('button', { name: w.cancelSubmit }));

it('shows a blank reason under the reason field', async () => {
  const reason = renderDialog();
  cancel();
  await waitFor(() => expect(reason.getAttribute('aria-invalid')).toBe('true'));
  const describedBy = reason.getAttribute('aria-describedby') ?? '';
  expect(document.getElementById(describedBy.split(' ').at(-1) ?? '')?.textContent).toBe(
    w.reasonRequired,
  );
});

it.each([
  ['a refusal with no text of its own', new ApiError(403, { code: 'forbidden' })],
  ['no answer', new TypeError('Failed to fetch')],
])('offers a retry on the form line for %s', async (_case, error) => {
  mockApi.onWrite(() => Promise.reject(error));
  fireEvent.change(renderDialog(), { target: { value: 'سفر' } });
  cancel();
  expect((await screen.findByRole('alert')).textContent).toBe(w.actionFailed);
});
