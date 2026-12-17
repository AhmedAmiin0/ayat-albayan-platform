import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { HELD, LESSON, NEXT, STUDENT, showPanel } from './lesson-panel.testing';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  useNavigate: () => vi.fn(),
}));

const r = t.teacherLessonPanel.resources;
const student = { id: STUDENT, code: 'AB-0183', name: 'سهيلة', tz: 'Asia/Riyadh' };
const held = lesson({
  id: HELD,
  starts_at: '2026-12-15T14:00:00.000Z',
  status: 'completed',
  students: [{ ...student, attendance: 'on_time', chargeable: true, seq: 4 }],
});
const resourcesOf = (id: string) => `/teachers/me/lessons/${id}/resources`;
const readPaths = () => mockApi.reads().map((x) => x.path);

describe('which lesson her materials go to', () => {
  afterEach(() => mockApi.reset());

  it('the next lesson by default; the last held one on a pick', async () => {
    showPanel(mockApi, { next: NEXT, lessons: [held] });
    const choice = await screen.findByRole('group', { name: r.forLesson });
    expect(readPaths()).toContain(resourcesOf(LESSON));
    const lastWord = r.lastLesson.split(' ·')[0] ?? '';
    const last = [...choice.querySelectorAll('button')].find((b) =>
      b.textContent.startsWith(lastWord),
    );
    fireEvent.click(last ?? document.body);
    await vi.waitFor(() => expect(readPaths()).toContain(resourcesOf(HELD)));
  });

  it('no held lesson: the next lesson only, no choice to make', async () => {
    showPanel(mockApi, { next: NEXT, lessons: [] });
    expect(await screen.findByText(r.empty)).toBeTruthy();
    expect(screen.queryByRole('group', { name: r.forLesson })).toBeNull();
  });

  it('no lesson ahead but one held: its materials still open', async () => {
    showPanel(mockApi, { next: null, lessons: [held] });
    expect(await screen.findByText(r.empty)).toBeTruthy();
    expect(readPaths()).toContain(resourcesOf(HELD));
  });
});
