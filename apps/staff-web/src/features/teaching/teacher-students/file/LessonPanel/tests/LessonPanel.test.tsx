import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { NEXT, showPanel } from './lesson-panel.testing';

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
const show = (next: unknown) => showPanel(mockApi, { next });
const headings = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);

describe('the lesson part of the teacher student file', () => {
  it('from the start on the server clock, move and cancel are closed with the reason', async () => {
    showPanel(mockApi, { next: NEXT, now: NEXT.starts_at });
    const move = await screen.findByRole('button', { name: w.reschedule });
    expect(move.hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: w.cancel }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByText(w.startedHint)).toBeTruthy();
  });

  it('before the start both are open, with no reason', async () => {
    show(NEXT);
    const move = await screen.findByRole('button', { name: w.reschedule });
    expect(move.hasAttribute('disabled')).toBe(false);
    expect(screen.queryByText(w.startedHint)).toBeNull();
  });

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
