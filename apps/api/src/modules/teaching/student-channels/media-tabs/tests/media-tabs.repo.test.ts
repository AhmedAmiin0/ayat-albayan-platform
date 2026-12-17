import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ChannelMediaTabsRepo } from '@/modules/teaching/student-channels/media-tabs/media-tabs.repo';
import { at, LESSON } from './media.builder';

const ST = 'st-1';
const read = (over: object = {}) => ({
  ...{ channelId: 'ch-1', studentId: ST, teacherId: undefined, before: undefined, limit: 2 },
  ...over,
});
const EDGE = { at: at(5), id: 'a1000000-0000-4000-8000-000000000001' };

describe("ChannelMediaTabsRepo: the resources tab's reads", () => {
  it("a teacher's lessons read keeps her own lessons; a family's every lesson", async () => {
    const lesson = { id: LESSON, starts_at: at(0), own: [{ student_id: ST }] };
    const f = fakeDb({ lessons: [{ data: [lesson] }, { data: [lesson] }] });
    const repo = new ChannelMediaTabsRepo(f.db);
    expect(await repo.resourceLessons(read({ teacherId: 't1' }))).toEqual([
      { id: LESSON, starts_at: at(0) },
    ]);
    await repo.resourceLessons(read());
    const teacherEq = f.calls.filter((c) => c.method === 'eq' && c.args[0] === 'teacher_id');
    expect(teacherEq.map((c) => c.args)).toEqual([['teacher_id', 't1']]);
    expect(f.argsOf('lessons', 'limit')?.[0]).toBeGreaterThan(0);
  });

  it('resources: by lesson id, newest first on (created_at, id), after the cursor', async () => {
    const f = fakeDb({ lesson_resources: [{ data: [] }] });
    const repo = new ChannelMediaTabsRepo(f.db);
    await repo.resources(read({ before: EDGE }), { kind: 'file', lessonIds: [LESSON] });
    expect(f.argsOf('lesson_resources', 'in')).toEqual(['lesson_id', [LESSON]]);
    expect(f.argsOf('lesson_resources', 'or')?.[0]).toBe(
      `created_at.lt."${EDGE.at}",id.lt.${EDGE.id}`,
    );
    const orders = f.calls.filter((c) => c.method === 'order').map((c) => c.args[0]);
    expect([orders, f.argsOf('lesson_resources', 'limit')]).toEqual([['created_at', 'id'], [3]]);
  });

  it('no lesson: no resources read at all', async () => {
    const f = fakeDb({});
    const repo = new ChannelMediaTabsRepo(f.db);
    expect(await repo.resources(read(), { kind: 'link', lessonIds: [] })).toEqual([]);
    expect(f.trips).toEqual([]);
  });

  it("a teacher's lesson spans keep her own lessons; another teacher's never come back", async () => {
    const span = { id: LESSON, starts_at: at(0), ends_at: at(45), own: [{ student_id: ST }] };
    const f = fakeDb({ lessons: [{ data: [span] }, { data: [span] }] });
    const repo = new ChannelMediaTabsRepo(f.db);
    const window = { studentId: ST, upTo: at(60), limit: 5 };
    await repo.lessons({ ...window, teacherId: 't1' });
    await repo.lessons({ ...window, teacherId: undefined });
    const teacherEq = f.calls.filter((c) => c.method === 'eq' && c.args[0] === 'teacher_id');
    expect(teacherEq.map((c) => c.args)).toEqual([['teacher_id', 't1']]);
  });

  it('messages page on (created_at, id) too', async () => {
    const f = fakeDb({ channel_messages: [{ data: [] }] });
    await new ChannelMediaTabsRepo(f.db).messages(read({ before: EDGE }), {
      ...{ kind: 'photo', bodyLike: '%' },
    });
    expect(f.argsOf('channel_messages', 'lte')).toEqual(['created_at', EDGE.at]);
    expect(f.argsOf('channel_messages', 'or')?.[0]).toContain(`id.lt.${EDGE.id}`);
  });
});
