import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CH, ST } from '@/modules/teaching/student-channels/channel.fakes';
import { at, LESSON, messageAt, resourceAt } from './media.builder';
import { mediaApp } from './media-tabs.fakes';

type App = Awaited<ReturnType<typeof mediaApp>>;
const T1 = 't1';
const TEACHER = `/teachers/me/channels/${ST}/media`;
const PORTAL = `/portal/students/${ST}/channel/media`;

describe('GET …/media: a chat saved media over HTTP', () => {
  let t: App;
  beforeAll(async () => {
    t = await mediaApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    t.queries.isOpen.mockResolvedValue(true);
  });

  it('the teacher reads a page of photos by date, signed, with the next cursor', async () => {
    const rows = [messageAt('m3', 30), messageAt('m2', 20), messageAt('m1', 10)];
    t.repo.messages.mockResolvedValueOnce(rows);
    const res = await t.call('GET', `${TEACHER}?tab=photos&limit=2`, 'teacher');
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.groups.map((g: { key: string }) => g.key)).toEqual(['d:2026-12-16']);
    expect(body.groups[0].items.map((i: { id: string }) => i.id)).toEqual(['m3', 'm2']);
    expect(body.groups[0].items[0].url).toBe('https://storage.test/get/c1/m3.jpg');
    expect([body.next_before, typeof body.server_now]).toEqual([`${at(20)}~m2`, 'string']);
    const read = { channelId: CH, studentId: ST, teacherId: T1, before: undefined, limit: 2 };
    expect(t.repo.messages).toHaveBeenCalledWith(read, expect.objectContaining({ kind: 'photo' }));
    expect(t.repo.resources).not.toHaveBeenCalled();
  });

  it('the family reads its files by lesson: a chat PDF and a lesson resource', async () => {
    t.repo.messages.mockResolvedValueOnce([messageAt('m1', 10, { kind: 'pdf' })]);
    t.repo.resourceLessons.mockResolvedValueOnce([{ id: LESSON, starts_at: at(0) }]);
    t.repo.resources.mockResolvedValueOnce([resourceAt('r1', 20)]);
    t.repo.lessons.mockResolvedValueOnce([{ id: LESSON, starts_at: at(0), ends_at: at(45) }]);
    const res = await t.call('GET', `${PORTAL}?tab=files&group=by_lesson`, 'guardian');
    expect(res.statusCode).toBe(200);
    const [group] = res.json().groups;
    expect([group.key, group.lesson.id]).toEqual([`l:${LESSON}`, LESSON]);
    expect(group.items.map((i: { id: string }) => i.id)).toEqual(['r1', 'm1']);
    expect(t.repo.resourceLessons).toHaveBeenCalledWith(
      expect.objectContaining({ studentId: ST, teacherId: undefined }),
    );
    expect(t.repo.resources).toHaveBeenCalledWith(expect.objectContaining({ studentId: ST }), {
      kind: 'file',
      lessonIds: [LESSON],
    });
  });

  it("a teacher's resources and lesson spans keep her own lessons only", async () => {
    t.repo.messages.mockResolvedValueOnce([messageAt('m1', 10, { kind: 'pdf' })]);
    await t.call('GET', `${TEACHER}?tab=links`, 'teacher');
    expect(t.repo.resourceLessons).toHaveBeenCalledWith(
      expect.objectContaining({ studentId: ST, teacherId: T1 }),
    );
    expect(t.repo.lessons).toHaveBeenCalledWith(
      expect.objectContaining({ studentId: ST, teacherId: T1 }),
    );
  });

  it('the cursor (instant and id) is passed on; a bad tab, zone or cursor is 400', async () => {
    const before = encodeURIComponent(`${at(5)}~${LESSON}`);
    await t.call('GET', `${TEACHER}?tab=voices&before=${before}`, 'teacher');
    expect(t.repo.messages).toHaveBeenCalledWith(
      expect.objectContaining({ before: { at: at(5), id: LESSON } }),
      expect.objectContaining({ kind: 'voice' }),
    );
    const bare = `${TEACHER}?tab=voices&before=${encodeURIComponent(at(5))}`;
    expect((await t.call('GET', bare, 'teacher')).statusCode).toBe(400);
    expect((await t.call('GET', `${TEACHER}?tab=videos`, 'teacher')).statusCode).toBe(400);
    expect((await t.call('GET', `${TEACHER}?tab=links&tz=Mars`, 'teacher')).statusCode).toBe(400);
  });

  it('the thread access rules: another teacher or family 404, family chat off 403', async () => {
    expect((await t.call('GET', `${TEACHER}?tab=photos`, 'oldTeacher')).statusCode).toBe(404);
    expect((await t.call('GET', `${PORTAL}?tab=photos`, 'otherGuardian')).statusCode).toBe(404);
    t.familyChat.enabled.mockResolvedValueOnce(false);
    expect((await t.call('GET', `${PORTAL}?tab=photos`, 'guardian')).statusCode).toBe(403);
    expect(t.repo.messages).not.toHaveBeenCalled();
  });

  it('a closed chat: an empty page, nothing read', async () => {
    t.queries.isOpen.mockResolvedValue(false);
    const res = await t.call('GET', `${PORTAL}?tab=photos`, 'guardian');
    expect([res.statusCode, res.json().groups, res.json().next_before]).toEqual([200, [], null]);
    expect(t.repo.messages).not.toHaveBeenCalled();
  });
});
