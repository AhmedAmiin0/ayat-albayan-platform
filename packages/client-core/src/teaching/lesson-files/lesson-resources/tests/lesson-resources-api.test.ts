import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { lessonResourceKeys, lessonResourcesApi } from '..';

const L = '11111111-1111-4111-8111-111111111111';
const S = '33333333-3333-4333-8333-333333333333';
const view = {
  id: '22222222-2222-4222-8222-222222222222',
  lesson_id: L,
  kind: 'link',
  title: 'سورة الملك',
  url: 'https://quran.com/67',
  mime: null,
  size_bytes: null,
  duration_ms: null,
  created_at: '2026-12-18T08:00:00+00:00',
};

describe('lessonResourcesApi', () => {
  it('reads each audience’s list under the lesson’s key', async () => {
    const api = answeringCall({ items: [view] });
    const resources = lessonResourcesApi(api.call);
    const queries = [
      resources.teacherListQuery(L),
      resources.staffListQuery(L),
      resources.portalListQuery({ studentId: S, lessonId: L }),
    ];
    for (const q of queries) {
      expect(q.queryKey.slice(0, 2)).toEqual(lessonResourceKeys.ofLesson(L));
      await expect(q.queryFn()).resolves.toEqual({ items: [view] });
    }
    expect(api.reads().map((r) => r.path)).toEqual([
      `/teachers/me/lessons/${L}/resources`,
      `/lessons/${L}/resources`,
      `/portal/students/${S}/lessons/${L}/resources`,
    ]);
  });

  it('keeps the three lists apart', () => {
    const keys = [
      lessonResourceKeys.teacher(L),
      lessonResourceKeys.staff(L),
      lessonResourceKeys.portal({ studentId: S, lessonId: L }),
    ].map((k) => k.join('/'));
    expect(new Set(keys).size).toBe(3);
  });

  it('posts a link to the teacher’s create route', async () => {
    const api = answeringCall(view);
    const body = { kind: 'link' as const, title: 'سورة الملك', url: 'https://quran.com/67' };
    await lessonResourcesApi(api.call).create({ lessonId: L, body });
    expect(api.writes()).toEqual([
      { method: 'POST', path: `/teachers/me/lessons/${L}/resources`, body },
    ]);
  });

  it('deletes by the resource id', async () => {
    const api = answeringCall(undefined);
    await lessonResourcesApi(api.call).remove(view.id);
    expect(api.writes()).toEqual([
      { method: 'DELETE', path: `/teachers/me/lesson-resources/${view.id}` },
    ]);
  });
});
