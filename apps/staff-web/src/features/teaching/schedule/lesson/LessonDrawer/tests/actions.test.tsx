import type { LessonView } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { ABRAR, JOUD, lesson, SUHAILA } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { LessonDrawer } from '@/features/teaching/schedule/lesson/LessonDrawer/LessonDrawer';
import { setConfirmationRequired } from '@ab/web-kit/testing';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
const UUID = '00000000-0000-4000-8000-000000000001';
/** The API names every row by uuid; the confirm's answer is parsed strictly. */
const confirmedView = lesson({
  id: UUID,
  status: 'confirmed',
  rule_id: null,
  teacher: { ...ABRAR, id: UUID },
  students: [{ ...SUHAILA, id: UUID }],
});
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

function renderDrawer(l: LessonView) {
  const onDone = vi.fn();
  render(
    <QueryClientProvider client={setConfirmationRequired(new QueryClient(), true)}>
      <LessonDrawer lesson={l} onClose={vi.fn()} onDone={onDone} />
    </QueryClientProvider>,
  );
  return { onDone, drawer: screen.getByRole('dialog') };
}

describe('LessonDrawer details and actions (R-SCH-01, R-SCH-03)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-04T15:00:00.000Z')); // the fixture lesson started an hour ago
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('write');
  });

  it('titles the drawer by the students and shows each zone once', () => {
    const { drawer } = renderDrawer(
      lesson({ students: [SUHAILA, JOUD], starts_at: '2026-12-06T14:00:00.000Z' }),
    );
    expect(within(drawer).getByRole('heading', { name: 'سهيلة وجود' })).toBeTruthy();
    expect(within(drawer).getByText(/عند الطالب 4:00 م بتوقيت القاهرة/)).toBeTruthy();
    expect(within(drawer).getByText(/عند المعلم\/ة 4:00 م بتوقيت القاهرة/)).toBeTruthy();
    expect(within(drawer).getByText('AB-0184')).toBeTruthy();
  });

  it('confirm is the one primary; it posts and reports «تم تأكيد الحلقة»', async () => {
    mockApi.onWrite(() => confirmedView);
    const { onDone } = renderDrawer(lesson({ id: 'l-9' }));
    fireEvent.click(screen.getByRole('button', { name: t.lessons.event.confirm }));
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(t.lessons.confirmed));
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/lessons/l-9/confirm',
      body: undefined,
    });
  });

  it('records attendance after the start, and words an invalid transition', async () => {
    mockApi.onWrite(() =>
      Promise.reject(
        new ApiError(409, { code: 'invalid_transition', from: 'completed', event: 'mark_late' }),
      ),
    );
    renderDrawer(lesson({ id: 'l-9', status: 'confirmed' }));
    const group = screen.getByRole('group', { name: t.teacherDash.markAttendance });
    fireEvent.click(within(group).getByRole('button', { name: t.lessons.event.mark_late }));
    expect(await screen.findByText(t.lessons.invalidTransition)).toBeTruthy();
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/lessons/l-9/status',
      body: { event: 'mark_late' },
    });
  });

  it('before the start only «اعتذر مسبقًا» is offered as an outcome', () => {
    renderDrawer(lesson({ starts_at: '2026-10-08T14:00:00.000Z' }));
    const group = screen.getByRole('group', { name: t.teacherDash.markAttendance });
    expect(
      within(group)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual([t.lessons.event.excuse]);
  });

  it('a closed lesson offers no actions', () => {
    renderDrawer(lesson({ status: 'rescheduled' }));
    expect(screen.queryByRole('button', { name: t.lessons.event.reschedule })).toBeNull();
    expect(screen.queryByRole('button', { name: t.lessons.cancelSubmit })).toBeNull();
  });
});
