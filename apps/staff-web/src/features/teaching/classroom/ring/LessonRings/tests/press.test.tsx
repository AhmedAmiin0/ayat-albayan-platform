import { aLessonCallState } from '@ab/client-core/lesson-call/testing';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { drawRings, LESSON, RING_PATH, SALMA } from './ring.testing';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const w = t.lessonCall.button;
const STARTED = { ring_id: 'd4444444-4444-4444-8444-444444444444', rings_left: 1 };

describe('pressing the ring', () => {
  afterEach(() => mockApi.reset());

  it('rings this student once, disabled while on its way, then reads the state again', async () => {
    let answer: (v: unknown) => void = () => undefined;
    mockApi.onWrite(() => new Promise((r) => (answer = r)));
    drawRings(mockApi, aLessonCallState().build());
    const button = await screen.findByRole('button', { name: new RegExp(w.toStudent) });
    fireEvent.click(button);
    await vi.waitFor(() => expect(button.hasAttribute('disabled')).toBe(true));
    fireEvent.click(button);
    expect(mockApi.writes()).toEqual([
      expect.objectContaining({ method: 'POST', path: RING_PATH, body: { studentId: SALMA.id } }),
    ]);
    answer({ ...STARTED, ends_at: '2026-12-18T10:05:30.000Z' });
    await vi.waitFor(() => expect(mockApi.reads()).toHaveLength(2));
  });

  it('409 daily_limit: says so, and the state read again shows the spent day', async () => {
    mockApi.onWrite(() => {
      throw new ApiError(409, { code: 'daily_limit', message: 'daily_limit' });
    });
    drawRings(mockApi, aLessonCallState().build());
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(w.toStudent) }));
    mockApi.answer('GET', RING_PATH, aLessonCallState().spent().build());
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(t.lessonCall.refusal.daily_limit);
    expect(
      (await screen.findByRole('button', { name: new RegExp(w.limit) })).hasAttribute('disabled'),
    ).toBe(true);
    expect(mockApi.writes()[0]?.path).toBe(`/lessons/${LESSON}/ring`);
  });
});
