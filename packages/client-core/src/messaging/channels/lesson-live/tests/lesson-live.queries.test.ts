import { describe, expect, it, vi } from 'vitest';
import type { Call } from '../../../../core/http';
import {
  lessonWindowQueryOptions,
  runningLessonQueryOptions,
  teacherRunningLessonsQueryOptions,
} from '../lesson-live.queries';
import { lessonLiveKeys } from '../lesson-live.keys';

const ST = 'a1111111-1111-4111-8111-111111111111';
const fakeCall = () => vi.fn(async () => ({ next: null, server_now: '2026-12-18T10:00:00.000Z' }));

describe('lesson-live queryOptions', () => {
  it('ask each audience’s own route, keyed by the key factory', async () => {
    const call = fakeCall();
    const teacher = lessonWindowQueryOptions(call as unknown as Call, { audience: 'teacher', studentId: ST });
    expect(teacher.queryKey).toEqual(lessonLiveKeys.window({ audience: 'teacher', studentId: ST }));
    await teacher.queryFn();
    expect(call).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', path: `/teachers/me/channels/${ST}/lesson-window` }));
    const portal = runningLessonQueryOptions(call as unknown as Call, { audience: 'portal', studentId: ST });
    await portal.queryFn();
    expect(call).toHaveBeenLastCalledWith(expect.objectContaining({ path: `/portal/students/${ST}/channel/running-lesson` }));
  });

  it('the teacher’s list, and a short stale time (events refresh it)', async () => {
    const call = fakeCall();
    const list = teacherRunningLessonsQueryOptions(call as unknown as Call);
    await list.queryFn();
    expect(call).toHaveBeenCalledWith(expect.objectContaining({ path: '/teachers/me/running-lessons' }));
    expect(list.staleTime).toBe(30_000);
    expect(lessonLiveKeys.running({ audience: 'teacher', studentId: ST })).not.toEqual(
      lessonLiveKeys.running({ audience: 'portal', studentId: ST }),
    );
  });
});
