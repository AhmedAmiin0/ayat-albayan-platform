import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { LessonPanel } from '@/features/teaching/teacher-students/file/LessonPanel';

const navigate = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  useNavigate: () => navigate,
}));

const w = t.teacherLessonPanel;
const STUDENT = 'b1111111-1111-4111-8111-111111111111';
const LESSON = 'a1111111-1111-4111-8111-111111111111';
const NOW = '2026-12-18T10:00:00.000Z';
const NEXT = {
  lesson_id: LESSON,
  starts_at: '2026-12-18T14:00:00.000Z',
  ends_at: '2026-12-18T14:45:00.000Z',
  opens_at: '2026-12-18T13:45:00.000Z',
  closes_at: '2026-12-18T14:45:00.000Z',
  state: 'early',
};
const base = `/teachers/me/channels/${STUDENT}`;
const show = (next: unknown) => {
  mockApi.answer('GET', `${base}/lesson-window`, { next, server_now: NOW });
  mockApi.answer('GET', `${base}/running-lesson`, { running: null, server_now: NOW });
  mockApi.answer('GET', `/teachers/me/lessons/${LESSON}/resources`, { items: [] });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LessonPanel studentId={STUDENT} tz="Asia/Riyadh" />
    </QueryClientProvider>,
  );
};
const headings = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);

describe('the lesson part of the teacher student file', () => {
  afterEach(() => mockApi.reset());

  it('orders the next lesson, its actions, its materials, then the chat', async () => {
    show(NEXT);
    await screen.findByRole('group', { name: w.actions });
    expect(await screen.findByText(w.resources.empty)).toBeTruthy();
    expect(headings()).toEqual([w.title, w.resources.title, w.chat.title]);
    const lesson = screen.getByRole('region', { name: w.title });
    expect(lesson.textContent).toMatch(/5:00|٥:٠٠/);
    const note = t.lessonLive.call.nextLesson.replace(' {time}', '');
    expect(
      within(lesson).getByText((text) => text.startsWith(note) && /5:00|٥:٠٠/.test(text)),
    ).toBeTruthy();
  });

  it('«reschedule» opens the move dialog, «cancel» the cancel dialog with the package note', async () => {
    show(NEXT);
    fireEvent.click(await screen.findByRole('button', { name: w.reschedule }));
    expect(screen.getByRole('dialog', { name: w.rescheduleTitle })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.common.cancel }));
    fireEvent.click(screen.getByRole('button', { name: w.cancel }));
    expect(screen.getByRole('dialog', { name: t.teacherBoard.cancelTitle }).textContent).toContain(
      t.teacherBoard.cancelHint,
    );
  });

  it('no lesson ahead: says so, no actions and no materials, the chat stays', async () => {
    show(null);
    expect(await screen.findByText(w.noLesson)).toBeTruthy();
    expect(screen.queryByRole('group', { name: w.actions })).toBeNull();
    expect(headings()).toEqual([w.title, w.chat.title]);
  });
});
