import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import {
  fakeNow,
  HELD,
  openEditTime,
  pick,
  SCHEDULED,
} from '@/features/teaching/schedule/edit-time/edit-time-fixture';

const mockApi = mockCall();
mockApi.onRead(() => []);
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

fakeNow();
afterEach(() => mockApi.reset('write'));

const reasonInput = () => screen.getByLabelText(t.lessons.timeEdit.reason);

it('shows a blank correction reason under the reason field and sends nothing', async () => {
  openEditTime(HELD);
  pick.duration(60);
  pick.save();
  await waitFor(() => expect(reasonInput().getAttribute('aria-invalid')).toBe('true'));
  const describedBy = reasonInput().getAttribute('aria-describedby') ?? '';
  expect(describedBy.split(' ').map((id) => document.getElementById(id)?.textContent)).toContain(
    t.lessons.error.reason_required,
  );
  expect(mockApi.writes()).toHaveLength(0);
});

it("shows the server's refusal on the form line, not under a field", async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(400, { code: 'date_in_past' })));
  openEditTime(SCHEDULED);
  pick.time('18:00');
  pick.save();
  expect((await screen.findByRole('alert')).textContent).toBe(t.lessons.error.date_in_past);
  expect(reasonInput().getAttribute('aria-invalid')).not.toBe('true');
});

it('a failed save over a clash keeps its refusal on the form line', async () => {
  const busy = '2026-10-05T15:00:00.000Z';
  const clash = { kind: 'teacher_busy', startsAt: busy, endsAt: busy };
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'conflict', conflicts: [clash] })));
  openEditTime(SCHEDULED);
  pick.time('18:00');
  pick.save();
  const reason = await screen.findByLabelText(t.lessons.timeEdit.overrideReasonEdit);
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'slot_taken' })));
  fireEvent.change(reason, { target: { value: 'family asked' } });
  fireEvent.click(screen.getByRole('button', { name: t.lessons.timeEdit.overrideEdit }));
  expect(await screen.findByText(t.lessons.slotTaken)).toBeTruthy();
  await act(() => new Promise((settle) => setTimeout(settle, 50)));
  expect(screen.getByText(t.lessons.slotTaken)).toBeTruthy();
});
