import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { ApiError, t } from '@ab/web-kit';
import { TeacherLessonCard } from '@/features/teaching/teacher/lessons/TeacherLessonCard';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const AHEAD = lesson({ id: 'b', starts_at: '2026-10-05T13:00:00.000Z' });
const w = t.teacherBoard;

const reasonField = (dialog: HTMLElement) => within(dialog).getByLabelText(new RegExp(w.reason));

function openCancel(onDone = vi.fn()) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TeacherLessonCard lesson={AHEAD} tz="Africa/Cairo" fallbackLink={null} onDone={onDone} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: w.cancel }));
  return { onDone, dialog: screen.getByRole('dialog', { name: w.cancelTitle }) };
}

describe('TeacherLessonPeers — «إلغاء الحلقة» (docs/46 C3, D3)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('write');
  });

  it('the reason is required: a blank one sends nothing', async () => {
    const { dialog } = openCancel();
    expect(within(dialog).getByText(w.cancelHint)).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText(new RegExp(w.reason)), {
      target: { value: '   ' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: w.cancelSubmit }));
    await waitFor(() => expect(reasonField(dialog).getAttribute('aria-invalid')).toBe('true'));
    expect(within(dialog).getByText(w.reasonRequired)).toBeTruthy();
    expect(mockApi.writes()).toHaveLength(0);
  });

  it('with a reason: her own route, one lesson, then the toast', async () => {
    mockApi.onWrite(() => answered({ ...AHEAD, status: 'cancelled_by_teacher' }));
    const { dialog, onDone } = openCancel();
    fireEvent.change(within(dialog).getByLabelText(new RegExp(w.reason)), {
      target: { value: ' مرض ' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: w.cancelSubmit }));
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(w.cancelledOk));
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/teachers/me/lessons/b/cancel',
      body: { reason: 'مرض' },
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a refusal stays in the dialog and says why', async () => {
    mockApi.onWrite(() =>
      Promise.reject(new ApiError(409, { code: 'lesson_started', message: 'lesson_started' })),
    );
    const { dialog } = openCancel();
    fireEvent.change(within(dialog).getByLabelText(new RegExp(w.reason)), {
      target: { value: 'سفر' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: w.cancelSubmit }));
    expect(await within(dialog).findByText(w.lessonStarted)).toBeTruthy();
  });

  it('«تراجع» closes without a request', () => {
    const { dialog } = openCancel();
    fireEvent.click(within(dialog).getByRole('button', { name: w.keep }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(mockApi.writes()).toHaveLength(0);
  });
});
