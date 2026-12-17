import { ApiError } from '@ab/client-core';
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { kid, lesson } from '@ab/web-kit/testing';
import { renderAt } from '@/test/render-at';
import { RescheduleCard } from '@/features/next-lesson/RescheduleCard';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const NOW = new Date('2026-10-26T10:00:00.000Z');
const A = t.portal.actions;
const S = t.portal.lessonScreen;
const LESSON = '/portal/students/s1/lessons/l1';
const SLOTS = {
  tz: 'Africa/Cairo',
  step_min: 30,
  slots: [{ starts_at: '2026-10-28T16:00:00.000Z', ends_at: '2026-10-28T16:30:00.000Z' }],
};
const RESULT = { lesson_id: 'l1', status: 'scheduled', counts: false };
const request = { id: 'r1', proposed_starts_at: '2026-10-29T15:00:00.000Z', note: null };
const decided = { decision_note: null, decided_at: null };
const open = () =>
  lesson({ status: 'scheduled', family: { group: false, counts: false, request: null } });
const pending = () =>
  lesson({
    status: 'scheduled',
    family: { group: false, counts: false, request: { ...request, ...decided, status: 'pending' } },
  });

const show = (l = open(), now = NOW) =>
  renderAt(<RescheduleCard lesson={l} student={kid()} now={now} />);

/** Opens the side panel, picks the one free time and sends the request. */
async function askAnotherTime() {
  fireEvent.click(await screen.findByRole('button', { name: A.request }));
  const free = await screen.findByRole('group', { name: t.booking.freeSlots });
  const [slot] = await within(free).findAllByRole('button');
  if (slot) fireEvent.click(slot);
  fireEvent.click(screen.getByRole('button', { name: A.send }));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  mockApi.onRead(() => SLOTS);
});

afterEach(() => {
  vi.useRealTimers();
  mockApi.reset();
});

describe('«طلب تغيير الموعد» on the student lesson screen (docs/72 Part 7 item 2)', () => {
  it('sends the picked free time (a UTC instant), then says it was sent', async () => {
    mockApi.onWrite(() => RESULT);
    show();
    expect(await screen.findByRole('heading', { name: S.reschedule })).toBeTruthy();
    expect(screen.getByText(S.rescheduleHint)).toBeTruthy();
    await askAnotherTime();
    expect(await screen.findByText(A.sentNotice)).toBeTruthy();
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: `${LESSON}/request`,
      body: { startsAt: '2026-10-28T16:00:00.000Z' },
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a time the teacher is busy at: the conflict line inside the panel, the panel stays', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'conflict' })));
    show();
    await askAnotherTime();
    const panel = await screen.findByRole('dialog', { name: A.request });
    expect(await within(panel).findByText(A.errors.conflict)).toBeTruthy();
  });

  it('another request already waiting, or the lesson started: said in the family’s words', async () => {
    for (const code of ['proposal_pending', 'lesson_started'] as const) {
      mockApi.onWrite(() => Promise.reject(new ApiError(409, { code })));
      show();
      await askAnotherTime();
      expect(await screen.findByText(A.errors[code])).toBeTruthy();
      cleanup();
    }
  });
});

describe('a request waiting for the answer', () => {
  it('shows the asked time and withdraws it, the lesson keeping its time', async () => {
    mockApi.onWrite(() => RESULT);
    show(pending());
    expect(await screen.findByText(/^طلبتم /)).toBeTruthy();
    expect(screen.getByText(S.pendingHint)).toBeTruthy();
    expect(screen.queryByRole('button', { name: A.request })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: A.withdraw }));
    expect(await screen.findByText(A.withdrawnNotice)).toBeTruthy();
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: `${LESSON}/withdraw`,
      body: undefined,
    });
  });

  it('a refused withdraw says why', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'no_request' })));
    show(pending());
    fireEvent.click(await screen.findByRole('button', { name: A.withdraw }));
    expect(await screen.findByText(A.errors.no_request)).toBeTruthy();
  });
});

it('a started lesson offers no change at all', async () => {
  show(open(), new Date('2026-10-27T16:01:00.000Z'));
  await vi.waitFor(() => expect(document.body.textContent).not.toContain(S.reschedule));
  expect(screen.queryByRole('button')).toBeNull();
});
