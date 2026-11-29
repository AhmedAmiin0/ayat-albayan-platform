import type { LessonView } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { setConfirmationRequired } from '@ab/web-kit/testing';
import { answered, lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { LessonDrawer } from '@/features/teaching/schedule/lesson/LessonDrawer/LessonDrawer';
import { mockCall } from '@ab/testing/mock-call';
import { parseResponse } from '@ab/client-core';

const mockApi = mockCall({ parse: parseResponse });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const c = t.lessons.correct;
const ENDED = '2000-01-01T10:00:00Z';
const AUTO_HELD: LessonView = {
  ...lesson({ id: 'l-7', status: 'completed', starts_at: ENDED }),
  auto_held: true,
};

function renderDrawer(l: LessonView, required = false) {
  const onDone = vi.fn();
  render(
    <QueryClientProvider client={setConfirmationRequired(new QueryClient(), required)}>
      <LessonDrawer lesson={l} onClose={vi.fn()} onDone={onDone} />
    </QueryClientProvider>,
  );
  return { onDone, drawer: screen.getByRole('dialog') };
}

afterEach(() => mockApi.reset('write'));

describe('LessonDrawer: no confirmation (owner 2026-11-02) and «تصحيح الحالة» (11-03)', () => {
  it('a scheduled lesson reads «مجدولة» and offers no «تأكيد الحلقة»', () => {
    const { drawer } = renderDrawer(lesson());
    expect(within(drawer).getByText(t.lessons.noConfirm.scheduled)).toBeTruthy();
    expect(within(drawer).queryByText(t.enums.lessonStatus.scheduled)).toBeNull();
    expect(within(drawer).queryByRole('button', { name: t.lessons.event.confirm })).toBeNull();
    // Cancelling stays, with every party (teacher, admin, student).
    fireEvent.click(within(drawer).getByRole('button', { name: t.lessons.cancelSubmit }));
    expect(screen.getByLabelText(t.lessons.by.student)).toBeTruthy();
  });

  it('with the confirmation on: «يحتاج تأكيد» and «تأكيد الحلقة» as before', () => {
    const { drawer } = renderDrawer(lesson(), true);
    expect(within(drawer).getByText(t.enums.lessonStatus.scheduled)).toBeTruthy();
    expect(within(drawer).getByRole('button', { name: t.lessons.event.confirm })).toBeTruthy();
  });

  it('a completed lesson recorded by hand offers no correction', () => {
    renderDrawer(lesson({ status: 'completed', starts_at: ENDED }));
    expect(screen.queryByText(c.outcomeTitle)).toBeNull();
  });

  it('held automatically: the three other statuses; «غائب» posts { to } and says it is done', async () => {
    mockApi.onWrite(() => answered(AUTO_HELD));
    const { drawer } = renderDrawer(AUTO_HELD);
    expect(within(drawer).getByText(c.outcomeHint)).toBeTruthy();
    expect(within(drawer).queryByRole('button', { name: c.to.completed })).toBeNull();
    fireEvent.click(within(drawer).getByRole('button', { name: c.to.no_show }));
    // It asks first and says whether the lesson counts from the package.
    expect(
      within(drawer).getByText(`${c.ask.replace('{to}', c.to.no_show)} ${c.counts.no_show}`),
    ).toBeTruthy();
    fireEvent.click(within(drawer).getByRole('button', { name: c.confirm }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/lessons/l-7/correct',
        body: { to: 'no_show' },
      }),
    );
    expect(await within(drawer).findByText(c.done)).toBeTruthy();
  });

  it('confirmation on (the default): an ended «يحتاج تأكيد» lesson offers all four', () => {
    const { drawer } = renderDrawer(lesson({ starts_at: ENDED }), true);
    for (const to of ['completed', 'no_show', 'excused', 'cancelled_by_teacher'] as const) {
      expect(within(drawer).getByRole('button', { name: c.to[to] })).toBeTruthy();
    }
  });

  it('an answer that is not a lesson is an error, never «done»', async () => {
    mockApi.onWrite(() => ({ id: 'l-7' }));
    renderDrawer(AUTO_HELD);
    fireEvent.click(screen.getByRole('button', { name: c.to.excused }));
    fireEvent.click(screen.getByRole('button', { name: c.confirm }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/lessons/l-7/correct',
        body: { to: 'excused' },
      }),
    );
    expect(screen.queryByText(c.done)).toBeNull();
  });

  it('a 409 not_auto_held reads in the lessons’ words', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'not_auto_held' })));
    renderDrawer(AUTO_HELD);
    fireEvent.click(screen.getByRole('button', { name: c.to.excused }));
    fireEvent.click(screen.getByRole('button', { name: c.confirm }));
    expect(await screen.findByText(t.lessons.error.not_auto_held)).toBeTruthy();
  });
});
