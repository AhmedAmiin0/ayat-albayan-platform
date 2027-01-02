import { counted } from '@ab/core';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { ApiError, t } from '@ab/web-kit';
import { pickDay } from '@/features/teaching/booking/wizard-fixture';
import { ChangeTimesDialog } from './ChangeTimesDialog';
import { MON, NOW, routeCourse, routeSend, SUB } from './course-actions-fixture';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const sunday = () => screen.findByRole('checkbox', { name: t.enums.weekday[0], checked: true });

function open(mode: 'admin' | 'sales' = 'sales') {
  const onDone = vi.fn();
  renderWithClient(
    <ChangeTimesDialog
      studentId="s1"
      subscriptionId={SUB}
      mode={mode}
      onClose={vi.fn()}
      onDone={onDone}
    />,
  );
  return onDone;
}

async function swapAndNext() {
  fireEvent.click(await sunday());
  await pickDay(1, '18:00');
  fireEvent.click(screen.getByRole('button', { name: t.booking.next }));
}

describe('ChangeTimesDialog «تغيير موعد الحلقات» (owner 2026-10-30)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(NOW));
    routeCourse(apiFetch);
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('checks and saves on the profile course-times routes; the remaining count is kept', async () => {
    routeSend(apiSend);
    const onDone = open();
    await swapAndNext();
    expect(await screen.findByText(counted(t.booking.courseChange.remaining, 5))).toBeTruthy();
    const check = apiSend.mock.calls.find(
      ([, p]) => p === '/students/s1/course-times/change/check',
    );
    expect(check?.[2]).toMatchObject({ subscriptionId: SUB, byday: [1, 3], startsAt: MON });
    fireEvent.click(screen.getByRole('button', { name: t.booking.courseChange.submit }));
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(t.courseActions.times.done));
    expect(apiSend).toHaveBeenCalledWith(
      'POST',
      '/students/s1/course-times/change',
      expect.objectContaining({
        byday: [1, 3],
        clientRequestId: expect.any(String),
      }),
    );
    expect(apiFetch).toHaveBeenCalledWith(`/students/s1/course-times/change?subscriptionId=${SUB}`);
  });

  it("the weekly read is the booking mode's (sales: /sales/booking/weekly-slots)", async () => {
    open();
    await sunday();
    await waitFor(() => {
      const paths = apiFetch.mock.calls.map(([p]) => String(p));
      expect(paths.some((p) => p.startsWith('/sales/booking/weekly-slots'))).toBe(true);
    });
  });

  it('the weekly read leaves out the course’s own lessons (excludeCourse)', async () => {
    open('admin');
    await sunday();
    await waitFor(() => {
      const paths = apiFetch.mock.calls.map(([p]) => String(p));
      const weekly = paths.find((p) => p.startsWith('/booking/weekly-slots'));
      expect(weekly).toContain(`excludeCourse=${SUB}`);
    });
  });

  it('a refused view names its code (404 course_not_found)', async () => {
    apiFetch.mockRejectedValue(new ApiError(404, { code: 'course_not_found' }));
    open('admin');
    expect(await screen.findByText(t.courseActions.errors.course_not_found)).toBeTruthy();
  });

  it.each([
    ['a shared course: who to take off first', { student: 'ليان', startsAt: MON }, 'ليان'],
    ['without a name: shared, or into the next package', {}, t.booking.error.course_unattributed],
  ])('refused, %s', async (_, tie, line) => {
    apiSend.mockRejectedValue(new ApiError(409, { code: 'course_unattributed', ...tie }));
    open('admin');
    await swapAndNext();
    expect((await screen.findByRole('alert')).textContent).toContain(line);
  });
});
