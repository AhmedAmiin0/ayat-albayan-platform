import { aLessonCallState } from '@ab/client-core/lesson-call/testing';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { AYA, drawRings, RING_PATH, SALMA } from './ring.testing';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const w = t.lessonCall.button;
const ring = (label: string) => screen.findByRole('button', { name: new RegExp(label) });

describe('the teacher rings a student who is not in the lesson (docs/79 §2)', () => {
  afterEach(() => mockApi.reset());

  it('asks the server about this student and offers «رنّ على الطالب»', async () => {
    drawRings(mockApi, aLessonCallState().build());
    expect((await ring(w.toStudent)).hasAttribute('disabled')).toBe(false);
    expect(mockApi.reads().map((r) => r.path)).toEqual([`${RING_PATH}?student=${SALMA.id}`]);
  });

  it('while it rings: «جارٍ الرنين…», disabled', async () => {
    drawRings(mockApi, aLessonCallState().rang('ringing').build());
    expect((await ring(w.ringing)).hasAttribute('disabled')).toBe(true);
  });

  it('the day spent: «رننت مرتين اليوم», disabled', async () => {
    drawRings(mockApi, aLessonCallState().rang('missed').spent().build());
    expect((await ring(w.limit)).hasAttribute('disabled')).toBe(true);
  });

  it.each([
    ['declined', w.declined.replace('{name}', SALMA.name)],
    ['missed', w.missed],
    ['answered', w.answered],
  ] as const)('the last ring %s shows under the button', async (state, text) => {
    drawRings(mockApi, aLessonCallState().rang(state).build());
    expect((await screen.findByRole('status')).textContent).toBe(text);
  });

  it.each(['call_disabled', 'call_window_closed', 'already_in_room'] as const)(
    'hidden when the gate answers %s',
    async (refusal) => {
      const client = drawRings(mockApi, aLessonCallState().refused(refusal).build());
      const read = () => client.getQueryCache().getAll()[0]?.state.status;
      await vi.waitFor(() => expect(read()).toBe('success'));
      expect(screen.queryByRole('button')).toBeNull();
    },
  );

  it('a group lesson: one named ring per student', async () => {
    drawRings(mockApi, aLessonCallState().build(), [SALMA, AYA]);
    await ring(w.toStudent);
    const names = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    expect(names).toEqual([`${w.toStudent}: ${SALMA.name}`, `${w.toStudent}: ${AYA.name}`]);
    expect(screen.getByText(AYA.name)).toBeTruthy();
  });
});
