import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../../core/http';
import { teacherLessonCalls } from '..';

const LESSON = '00000000-0000-4000-8000-000000000001';

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('teacherLessonCalls (docs/46 C3, C4)', () => {
  it('reads her own profile, and refuses one with a readable id', async () => {
    const { client, request } = clientAnswering({ id: 't1', students: [] });
    await expect(teacherLessonCalls(client).me()).rejects.toThrow(ApiError);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: '/teachers/me' }));
  });

  it('reads her week by its window, and refuses an answer that is no lesson list', async () => {
    const { client, request } = clientAnswering([{ id: LESSON }]);
    const week = { from: '2026-10-04T00:00:00.000Z', to: '2026-10-11T00:00:00.000Z' };
    await expect(teacherLessonCalls(client).lessons(week)).rejects.toThrow(ApiError);
    const query = 'from=2026-10-04T00%3A00%3A00.000Z&to=2026-10-11T00%3A00%3A00.000Z';
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/teachers/me/lessons?${query}` }),
    );
  });

  it('answers an empty week as no lessons', async () => {
    const { client } = clientAnswering([]);
    const week = { from: '2026-10-04T00:00:00.000Z', to: '2026-10-11T00:00:00.000Z' };
    await expect(teacherLessonCalls(client).lessons(week)).resolves.toEqual([]);
  });

  it('cancels her own lesson by its id with the reason as the body', async () => {
    const { client, request } = clientAnswering({ id: LESSON });
    const body = { reason: 'سفر' };
    await expect(teacherLessonCalls(client).cancel({ id: LESSON }, body)).rejects.toThrow(ApiError);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        path: `/teachers/me/lessons/${LESSON}/cancel`,
        body,
      }),
    );
  });

  it('confirms her attendance without a body', async () => {
    const { client, request } = clientAnswering(null);
    await expect(teacherLessonCalls(client).confirm({ id: LESSON })).rejects.toThrow(ApiError);
    const path = `/teachers/me/lessons/${LESSON}/confirm-attendance`;
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', path }));
  });

  it('names the time she was asked about when the push button confirms (docs/76 §5)', async () => {
    const { client, request } = clientAnswering(null);
    const body = { expectedStartsAt: '2026-10-04T14:00:00.000Z' };
    const confirm = teacherLessonCalls(client).confirm({ id: LESSON }, body);
    await expect(confirm).rejects.toThrow(ApiError);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ body }));
  });
});
