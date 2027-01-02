import { daysBefore } from '@ab/shared';
import { riyadhToday } from '@ab/time';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { ApiError, t } from '@ab/web-kit';
import { CoursePauseSheet } from '@/features/teaching/course-pause/CoursePauseSheet';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});
const words = t.coursePause;

function open() {
  mockApi.onRead(async () => ({ from_date: riyadhToday(), until_date: null, lessons: 1 }));
  renderWithClient(<CoursePauseSheet studentId="s-1" onClose={vi.fn()} onDone={vi.fn()} />);
}

it('shows a past start under the start field only', () => {
  open();
  const from = screen.getByLabelText(words.from);
  fireEvent.change(from, { target: { value: daysBefore(riyadhToday(), 1) } });
  expect(from.getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByLabelText(words.until).getAttribute('aria-invalid')).not.toBe('true');
});

it('shows a refusal with no word of its own as the generic line on the form line', async () => {
  open();
  mockApi.onWrite(() => Promise.reject(new ApiError(403, { code: 'forbidden' })));
  fireEvent.click(screen.getByRole('button', { name: words.confirm }));
  await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(words.errors.generic));
});

it('a course another student shares: says who to take off first, and blocks the confirm', async () => {
  const tie = { student: 'ليان', startsAt: '2026-11-04T14:00:00.000Z' };
  mockApi.onRead(async () => {
    throw new ApiError(409, { code: 'course_unattributed', ...tie });
  });
  renderWithClient(<CoursePauseSheet studentId="s-1" onClose={vi.fn()} onDone={vi.fn()} />);
  expect((await screen.findByRole('alert')).textContent).toContain(tie.student);
  const confirm = screen.getByRole<HTMLButtonElement>('button', { name: words.confirm });
  await waitFor(() => expect(confirm.disabled).toBe(true));
});

it('a shared course whose student has no name still says why the confirm is blocked', async () => {
  const tie = { student: '', startsAt: null };
  mockApi.onRead(() => Promise.reject(new ApiError(409, { code: 'course_unattributed', ...tie })));
  renderWithClient(<CoursePauseSheet studentId="s-1" onClose={vi.fn()} onDone={vi.fn()} />);
  const line = (await screen.findByRole('alert')).textContent;
  expect(line).toBe(words.errors.course_unattributed);
});
