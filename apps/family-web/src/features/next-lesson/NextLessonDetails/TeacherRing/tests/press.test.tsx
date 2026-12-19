import { aLessonCallState } from '@ab/client-core/lesson-call/testing';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { kid, lesson } from '@ab/web-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { renderAt } from '@/test/render-at';
import { TeacherRing } from '@/features/next-lesson/NextLessonDetails/TeacherRing';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const w = t.lessonCall.button;
const PATH = '/portal/students/s1/lessons/l1/ring';
const button = (label: string) => screen.findByRole('button', { name: new RegExp(label) });

describe('pressing «رنّ على المعلم»', () => {
  afterEach(() => mockApi.reset());

  it('rings once, disabled while on its way, then reads the state again', async () => {
    let answer: (v: unknown) => void = () => undefined;
    mockApi.onWrite(() => new Promise((r) => (answer = r)));
    mockApi.answer('GET', PATH, aLessonCallState().build());
    renderAt(<TeacherRing lesson={lesson()} student={kid()} />);
    const ring = await button(w.toTeacher);
    fireEvent.click(ring);
    await vi.waitFor(() => expect(ring.hasAttribute('disabled')).toBe(true));
    fireEvent.click(ring);
    expect(mockApi.writes()).toEqual([expect.objectContaining({ method: 'POST', path: PATH })]);
    answer({ ring_id: 'd4444444-4444-4444-8444-444444444444', rings_left: 1, ends_at: 'x' });
    await vi.waitFor(() => expect(mockApi.reads()).toHaveLength(2));
  });

  it('409 daily_limit: says so, and the state read again shows the spent day', async () => {
    mockApi.onWrite(() => {
      throw new ApiError(409, { code: 'daily_limit', message: 'daily_limit' });
    });
    mockApi.answer('GET', PATH, aLessonCallState().build());
    renderAt(<TeacherRing lesson={lesson()} student={kid()} />);
    fireEvent.click(await button(w.toTeacher));
    mockApi.answer('GET', PATH, aLessonCallState().spent().build());
    expect((await screen.findByRole('alert')).textContent).toBe(t.lessonCall.refusal.daily_limit);
    expect((await button(w.limit)).hasAttribute('disabled')).toBe(true);
  });
});
