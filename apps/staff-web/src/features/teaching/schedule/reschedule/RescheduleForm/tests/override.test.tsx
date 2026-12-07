import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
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

const BUSY = { kind: 'teacher_busy', startsAt: FREE, endsAt: FREE };

it('a failed booking over a clash keeps its refusal on the form line', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'conflict', conflicts: [BUSY] })));
  fireEvent.click(await renderPicked());
  const reason = await screen.findByLabelText(t.booking.overrideReason);
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'slot_taken' })));
  fireEvent.change(reason, { target: { value: 'family asked' } });
  fireEvent.click(screen.getByRole('button', { name: t.booking.override }));
  expect(await screen.findByText(t.lessons.slotTaken)).toBeTruthy();
  await act(() => new Promise((settle) => setTimeout(settle, 50)));
  expect(screen.getByText(t.lessons.slotTaken)).toBeTruthy();
});
