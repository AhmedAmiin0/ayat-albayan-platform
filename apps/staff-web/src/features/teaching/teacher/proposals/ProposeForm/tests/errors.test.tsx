import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { ProposeForm } from '@/features/teaching/teacher/proposals/ProposeForm';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
});
afterEach(() => {
  vi.useRealTimers();
  mockApi.reset('write');
});

const MONDAY = lesson({ id: 'b', starts_at: '2026-10-05T13:00:00.000Z', status: 'confirmed' });

function renderForm() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProposeForm lesson={MONDAY} tz="Africa/Cairo" onBack={vi.fn()} onDone={vi.fn()} />
    </QueryClientProvider>,
  );
  return screen.getByLabelText(t.teacherDash.propose.date);
}

const errorUnder = (input: HTMLElement) => {
  const describedBy = input.getAttribute('aria-describedby') ?? '';
  return document.getElementById(describedBy.split(' ').at(-1) ?? '')?.textContent;
};

it('keeps send off without a date and shows a blank date under it', async () => {
  const date = renderForm();
  fireEvent.change(date, { target: { value: '' } });
  const submit = screen.getByRole<HTMLButtonElement>('button', {
    name: t.teacherDash.propose.submit,
  });
  expect(submit.disabled).toBe(true);
  fireEvent.submit(screen.getByRole('form', { name: t.teacherDash.propose.title }));
  await waitFor(() => expect(date.getAttribute('aria-invalid')).toBe('true'));
  expect(errorUnder(date)).toBe(t.common.required);
  expect(mockApi.writes()).toHaveLength(0);
});

it("shows the server's refusal on the form line, not under the date", async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'proposal_pending' })));
  const date = renderForm();
  fireEvent.click(screen.getByRole('button', { name: t.teacherDash.propose.submit }));
  expect((await screen.findByRole('alert')).textContent).toBe(t.lessons.error.proposal_pending);
  expect(date.getAttribute('aria-invalid')).not.toBe('true');
});

it('an unanswered send reads the generic error, as before', async () => {
  mockApi.onWrite(() => Promise.reject(new TypeError('Failed to fetch')));
  renderForm();
  fireEvent.click(screen.getByRole('button', { name: t.teacherDash.propose.submit }));
  expect((await screen.findByRole('alert')).textContent).toBe(t.common.error);
});
