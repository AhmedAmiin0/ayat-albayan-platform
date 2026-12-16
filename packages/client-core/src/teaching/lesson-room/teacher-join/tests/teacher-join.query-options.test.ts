import { teacherJoinRoutes } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { answeringCall, parsedCall } from '../../../../core/http/testing/answering-call';
import { teacherJoinKeys } from '../teacher-join.keys';
import { teacherJoinTargetQueryOptions } from '../teacher-join.query-options';

const token = 'AbCdEf12_3.sig-nature_9';
const lessonId = '7f0c2b9e-6f4a-4c1d-9a51-2f3c8e1d4b60';
const classroom = { where: 'classroom', lesson_id: lessonId, url: null };
const external = { where: 'external', lesson_id: lessonId, url: 'https://zoom.us/j/1' };

describe('teacherJoinKeys', () => {
  it('is the target route key, one cache entry per token', () => {
    expect(teacherJoinKeys).toBe(teacherJoinRoutes.target.key);
    expect(teacherJoinKeys.of({ token })).not.toEqual(teacherJoinKeys.of({ token: `${token}x` }));
  });
});

describe('teacherJoinTargetQueryOptions', () => {
  it('asks GET /teacher/join-links/:token and keys the cache by the token', async () => {
    const api = answeringCall(classroom);
    const query = teacherJoinTargetQueryOptions(api.call, token);
    expect(query.queryKey).toEqual(teacherJoinKeys.of({ token }));
    await expect(query.queryFn()).resolves.toEqual(classroom);
    expect(api.reads()).toEqual([{ method: 'GET', path: `/teacher/join-links/${token}` }]);
  });

  it('is read fresh each time: never on disk, never kept, never retried', () => {
    const query = teacherJoinTargetQueryOptions(answeringCall(classroom).call, token);
    expect(query).toMatchObject({ meta: { noPersist: true }, gcTime: 0, retry: false });
  });

  it('passes an external meeting link through as parsed', async () => {
    const api = answeringCall(external);
    await expect(teacherJoinTargetQueryOptions(api.call, token).queryFn()).resolves.toEqual(
      external,
    );
  });

  it('refuses an answer outside the contract', async () => {
    const api = answeringCall({ ...external, url: 'not a link' });
    const failure = await teacherJoinTargetQueryOptions(api.call, token)
      .queryFn()
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });

  it('lets the 404 of an unknown, expired or foreign token through', async () => {
    const api = parsedCall();
    api.onRead(() => Promise.reject(new ApiError(404)));
    await expect(teacherJoinTargetQueryOptions(api.call, token).queryFn()).rejects.toThrow(
      'API 404',
    );
  });
});
