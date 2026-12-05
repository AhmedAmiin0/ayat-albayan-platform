import type { LessonView } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { LessonDrawer } from '@/features/teaching/schedule/lesson/LessonDrawer/LessonDrawer';
import { setConfirmationRequired } from '@ab/web-kit/testing';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const reasonInvalid = () => screen.getByLabelText(t.lessons.reason).getAttribute('aria-invalid');

function openCancel(l: LessonView) {
  const onDone = vi.fn();
  render(
    <QueryClientProvider client={setConfirmationRequired(new QueryClient(), true)}>
      <LessonDrawer lesson={l} onClose={vi.fn()} onDone={onDone} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: t.lessons.cancelSubmit }));
  return onDone;
}

describe('LessonDrawer cancel (R-SCH-07)', () => {
  afterEach(() => mockApi.reset('write'));

  it('needs a reason, then cancels this lesson by the chosen party', async () => {
    mockApi.onWrite(() => []);
    const onDone = openCancel(lesson({ id: 'l-3' }));
    const form = screen.getByRole('form', { name: t.lessons.cancelTitle });
    fireEvent.submit(form);
    await waitFor(() => expect(reasonInvalid()).toBe('true'));
    expect(screen.getByText(t.common.required)).toBeTruthy();
    expect(mockApi.writes()).toHaveLength(0);

    fireEvent.click(screen.getByLabelText(t.lessons.by.teacher));
    fireEvent.change(screen.getByLabelText(t.lessons.reason), { target: { value: 'مرض' } });
    fireEvent.submit(form);
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(t.lessons.cancelled));
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/lessons/l-3/cancel',
      body: { scope: 'one', by: 'teacher', reason: 'مرض' },
    });
  });

  it('scope «هذه الحلقة وكل ما بعدها» cancels the series', async () => {
    mockApi.onWrite(() => []);
    const onDone = openCancel(lesson({ id: 'l-3' }));
    fireEvent.click(screen.getByLabelText(t.lessons.scope.rule));
    fireEvent.click(screen.getByLabelText(t.lessons.by.student));
    fireEvent.change(screen.getByLabelText(t.lessons.reason), { target: { value: 'سفر' } });
    fireEvent.submit(screen.getByRole('form', { name: t.lessons.cancelTitle }));
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(t.lessons.seriesCancelled));
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/lessons/l-3/cancel',
      body: { scope: 'rule', by: 'student', reason: 'سفر' },
    });
  });

  it('a one-off lesson (no rule) can only be cancelled alone; back returns to the details', () => {
    openCancel(lesson({ rule_id: null }));
    expect(screen.getByLabelText(t.lessons.scope.rule).hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: t.lessons.back }));
    expect(screen.getByRole('button', { name: t.lessons.event.confirm })).toBeTruthy();
  });
});
