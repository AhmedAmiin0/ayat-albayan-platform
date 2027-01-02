import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { CancelForm } from '@/features/teaching/schedule/reschedule/CancelForm';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('write'));

function renderForm() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CancelForm lesson={lesson({ id: 'l-9' })} onBack={vi.fn()} onDone={vi.fn()} />
    </QueryClientProvider>,
  );
  return screen.getByLabelText(t.lessons.reason);
}

it('shows a blank reason under the reason field and sends nothing', async () => {
  const reason = renderForm();
  fireEvent.click(screen.getByRole('button', { name: t.lessons.cancelSubmit }));
  await waitFor(() => expect(reason.getAttribute('aria-invalid')).toBe('true'));
  const describedBy = reason.getAttribute('aria-describedby') ?? '';
  expect(document.getElementById(describedBy.split(' ').at(-1) ?? '')?.textContent).toBe(
    t.common.required,
  );
  expect(mockApi.writes()).toHaveLength(0);
});

it("shows the server's lesson code on the form line", async () => {
  mockApi.onWrite(() => {
    throw new ApiError(409, { code: 'invalid_transition' });
  });
  const reason = renderForm();
  fireEvent.change(reason, { target: { value: 'سفر' } });
  fireEvent.click(screen.getByRole('button', { name: t.lessons.cancelSubmit }));
  expect((await screen.findByRole('alert')).textContent).toBe(t.lessons.invalidTransition);
  expect(reason.getAttribute('aria-invalid')).not.toBe('true');
});

it('a series another student shares: names who to take off first, on the form line', async () => {
  const tie = { student: 'ليان', startsAt: '2026-11-04T14:00:00.000Z' };
  mockApi.onWrite(() => {
    throw new ApiError(409, { code: 'course_unattributed', ...tie });
  });
  const reason = renderForm();
  fireEvent.change(reason, { target: { value: 'سفر' } });
  fireEvent.click(screen.getByRole('button', { name: t.lessons.cancelSubmit }));
  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain(tie.student));
});

it('a series refused without a name: shared, or running into the next package', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'course_unattributed' })));
  const reason = renderForm();
  fireEvent.change(reason, { target: { value: 'سفر' } });
  fireEvent.click(screen.getByRole('button', { name: t.lessons.cancelSubmit }));
  const line = t.booking.error.course_unattributed;
  await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(line));
});
