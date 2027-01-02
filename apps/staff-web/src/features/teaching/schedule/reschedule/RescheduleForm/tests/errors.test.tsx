import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { RescheduleForm } from '@/features/teaching/schedule/reschedule/RescheduleForm';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const FREE = '2026-10-06T14:00:00.000Z'; // Tue 17:00 Riyadh
const SLOTS = {
  teacher_tz: 'Africa/Cairo',
  step_min: 45,
  slots: [{ starts_at: FREE, ends_at: FREE, conflicts: [] }],
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  mockApi.onRead(() => SLOTS);
});
afterEach(() => {
  vi.useRealTimers();
  mockApi.reset();
});

async function renderPicked() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RescheduleForm
        lesson={lesson({ id: 'l-1', starts_at: '2026-10-04T14:00:00.000Z' })}
        onBack={vi.fn()}
        onDone={vi.fn()}
      />
    </QueryClientProvider>,
  );
  const submit = screen.getByRole<HTMLButtonElement>('button', {
    name: t.lessons.rescheduleSubmit,
  });
  expect(submit.disabled).toBe(true);
  const day = await screen.findByRole('region', { name: new RegExp(`^${t.enums.weekday[2]} `) });
  fireEvent.click(within(day).getByRole('button', { name: /5:00 م/ }));
  return submit;
}

it('shows a too long reason under the reason field and sends nothing', async () => {
  const submit = await renderPicked();
  const reason = screen.getByLabelText(t.reschedule.reason);
  fireEvent.change(reason, { target: { value: 'س'.repeat(501) } });
  fireEvent.click(submit);
  expect(await screen.findByText(t.common.invalidValue)).toBeTruthy();
  expect(reason.getAttribute('aria-invalid')).toBe('true');
  expect(mockApi.writes()).toHaveLength(0);
});

it("shows the server's slot_taken on the form line", async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'slot_taken' })));
  fireEvent.click(await renderPicked());
  expect((await screen.findByRole('alert')).textContent).toBe(t.lessons.slotTaken);
});

it.each([
  [
    'names who to take off first',
    { student: 'ليان', startsAt: '2026-10-04T14:00:00.000Z' },
    'ليان',
  ],
  ['without a name', {}, t.booking.error.course_unattributed],
])('a series refused %s', async (_, tie, line) => {
  const refused = new ApiError(409, { code: 'course_unattributed', ...tie });
  mockApi.onWrite(() => Promise.reject(refused));
  fireEvent.click(await renderPicked());
  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain(line));
});
