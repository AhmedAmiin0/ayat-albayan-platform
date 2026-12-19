import { aLessonCallState } from '@ab/client-core/lesson-call/testing';
import type { LessonCallState } from '@ab/schedule';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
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
const draw = (state: LessonCallState) => {
  mockApi.answer('GET', PATH, state);
  return renderAt(<TeacherRing lesson={lesson()} student={kid()} />).client;
};
const ring = (label: string) => screen.findByRole('button', { name: new RegExp(label) });

describe('the family rings the teacher (docs/79 §2)', () => {
  afterEach(() => mockApi.reset());

  it('«رنّ على المعلم» for this student and lesson, naming the teacher', async () => {
    draw(aLessonCallState().build());
    const button = await ring(w.toTeacher);
    expect(button.getAttribute('aria-label')).toBe(`${w.toTeacher}: أبرار`);
    expect(mockApi.reads().map((r) => r.path)).toEqual([PATH]);
  });

  it('while it rings: «جارٍ الرنين…», disabled', async () => {
    draw(aLessonCallState().rang('ringing').build());
    expect((await ring(w.ringing)).hasAttribute('disabled')).toBe(true);
  });

  it('the day spent: «رننت مرتين اليوم», disabled', async () => {
    draw(aLessonCallState().rang('declined').spent().build());
    expect((await ring(w.limit)).hasAttribute('disabled')).toBe(true);
  });

  it.each([
    ['declined', w.declined.replace('{name}', 'أبرار')],
    ['missed', w.missed],
    ['answered', w.answered],
  ] as const)('the last ring %s shows under the button', async (state, text) => {
    draw(aLessonCallState().rang(state).build());
    expect((await screen.findByRole('status')).textContent).toBe(text);
  });

  it.each(['call_disabled', 'call_window_closed', 'already_in_room'] as const)(
    'hidden when the gate answers %s',
    async (refusal) => {
      const client = draw(aLessonCallState().refused(refusal).build());
      const read = () => client.getQueryCache().getAll()[0]?.state.status;
      await vi.waitFor(() => expect(read()).toBe('success'));
      expect(screen.queryByRole('button', { name: new RegExp(w.toTeacher) })).toBeNull();
    },
  );
});
