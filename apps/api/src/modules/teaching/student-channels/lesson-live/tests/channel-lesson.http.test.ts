import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { channelApp, OTHER, ST } from '@/modules/teaching/student-channels/channel.fakes';

const L1 = '61000000-0000-4000-8000-000000000001';
const LESSON = { id: L1, starts_at: '2026-12-18T10:00:00+00:00', ends_at: '2026-12-18T10:30:00+00:00' };
const TEACHER_IN = { role: 'teacher', user_id: 'p-t1', join_link_id: null, entered_at: '2026-12-18T10:01:00+00:00', left_at: null, link: null };
const LINK = { student_id: ST, sent_for_student_id: null };
const STUDENT_IN = { role: 'guest', user_id: null, join_link_id: 'jl-1', entered_at: '2026-12-18T10:02:00+00:00', left_at: null, link: LINK };
const ROOM = { ...LESSON, status: 'scheduled' as const, room_ended_at: null, people: [TEACHER_IN, STUDENT_IN], students: [ST] };
const NOW = new Date('2026-12-18T09:50:00Z');

let h: Awaited<ReturnType<typeof channelApp>>;
beforeAll(async () => {
  h = await channelApp();
});
afterAll(() => h.app.close());
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  h.lessons.windowLessons.mockResolvedValue([{ ...LESSON, room_opened_at: null }]);
  h.lessons.liveOfStudent.mockResolvedValue([ROOM]);
  h.lessons.liveOfTeacher.mockResolvedValue([ROOM]);
  h.familyChat.enabled.mockResolvedValue(true);
});

describe('GET …/lesson-window', () => {
  it('the teacher: the next lesson open now with the server clock, their own lessons only', async () => {
    const res = await h.call('GET', `/teachers/me/channels/${ST}/lesson-window`, 'teacher');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      next: { lesson_id: L1, starts_at: LESSON.starts_at, ends_at: LESSON.ends_at, opens_at: '2026-12-18T09:45:00.000Z', closes_at: '2026-12-18T10:30:00.000Z', state: 'open' },
      server_now: NOW.toISOString(),
    });
    expect(h.lessons.windowLessons).toHaveBeenCalledWith({ studentId: ST, teacherId: 't1' }, NOW);
  });

  it('the family: every teacher’s lessons of their student', async () => {
    const res = await h.call('GET', `/portal/students/${ST}/channel/lesson-window`, 'guardian');
    expect(res.json().next.state).toBe('open');
    expect(h.lessons.windowLessons).toHaveBeenCalledWith({ studentId: ST, teacherId: null }, NOW);
  });

  it('null when nothing is ahead', async () => {
    h.lessons.windowLessons.mockResolvedValue([]);
    const res = await h.call('GET', `/teachers/me/channels/${ST}/lesson-window`, 'teacher');
    expect(res.json()).toEqual({ next: null, server_now: NOW.toISOString() });
  });

  it('gated like the chat: another teacher or family 404, the chat off 403, an admin has no route', async () => {
    expect((await h.call('GET', `/teachers/me/channels/${ST}/lesson-window`, 'oldTeacher')).statusCode).toBe(404);
    expect((await h.call('GET', `/portal/students/${OTHER}/channel/lesson-window`, 'guardian')).statusCode).toBe(404);
    expect((await h.call('GET', `/portal/students/${ST}/channel/lesson-window`, 'teacher')).statusCode).toBe(403);
    h.familyChat.enabled.mockResolvedValue(false);
    expect((await h.call('GET', `/portal/students/${ST}/channel/lesson-window`, 'guardian')).statusCode).toBe(403);
    expect(h.lessons.windowLessons).not.toHaveBeenCalled();
  });
});

describe('GET …/running-lesson', () => {
  beforeEach(() => vi.setSystemTime(new Date('2026-12-18T10:10:00Z')));

  it('the teacher: inside when their own login is in the room', async () => {
    const res = await h.call('GET', `/teachers/me/channels/${ST}/running-lesson`, 'teacher');
    expect(res.json()).toEqual({
      running: { lesson_id: L1, started_at: TEACHER_IN.entered_at, ends_at: LESSON.ends_at,
        inside: true },
      server_now: '2026-12-18T10:10:00.000Z',
    });
  });

  it('the family: inside when someone came in by the student’s link', async () => {
    const res = await h.call('GET', `/portal/students/${ST}/channel/running-lesson`, 'guardian');
    expect(res.json().running).toMatchObject({ lesson_id: L1, inside: true });
    h.lessons.liveOfStudent.mockResolvedValue([{ ...ROOM, people: [TEACHER_IN] }]);
    const out = await h.call('GET', `/portal/students/${ST}/channel/running-lesson`, 'guardian');
    expect(out.json().running.inside).toBe(false);
  });

  it('null once ended for everyone', async () => {
    h.lessons.liveOfStudent.mockResolvedValue([{ ...ROOM, room_ended_at: '2026-12-18T10:09:00+00:00' }]);
    const res = await h.call('GET', `/teachers/me/channels/${ST}/running-lesson`, 'teacher');
    expect(res.json().running).toBeNull();
  });

  it('another family’s student 404, never read', async () => {
    expect((await h.call('GET', `/portal/students/${OTHER}/channel/running-lesson`, 'guardian')).statusCode).toBe(404);
    expect(h.lessons.liveOfStudent).not.toHaveBeenCalled();
  });
});

describe('GET /teachers/me/running-lessons', () => {
  it('one row per student of each running lesson of this teacher', async () => {
    vi.setSystemTime(new Date('2026-12-18T10:10:00Z'));
    const res = await h.call('GET', '/teachers/me/running-lessons', 'teacher');
    expect(res.json().items).toEqual([
      { lesson_id: L1, student_id: ST, started_at: TEACHER_IN.entered_at, ends_at: LESSON.ends_at,
        inside: true },
    ]);
    expect(h.lessons.liveOfTeacher).toHaveBeenCalledWith('t1', new Date('2026-12-18T10:10:00Z'));
  });

  it('a teacher login without a teachers row is 404 teacher_not_linked; a family has no route', async () => {
    h.teachers.idByProfile.mockResolvedValueOnce(null);
    expect((await h.call('GET', '/teachers/me/running-lessons', 'teacher')).json().code).toBe('teacher_not_linked');
    expect((await h.call('GET', '/teachers/me/running-lessons', 'guardian')).statusCode).toBe(403);
  });
});

describe('the running lesson past the end: can_join (docs/72 Part 7 item 3)', () => {
  const LEFT = '2026-12-18T10:35:00+00:00';
  const SUB = { ...TEACHER_IN, user_id: 'p-sub' };
  const SENT = { student_id: null, sent_for_student_id: ST };
  const teacherRead = async () => (await h.call('GET', `/teachers/me/channels/${ST}/running-lesson`, 'teacher')).json().running;
  const familyRead = async () => (await h.call('GET', `/portal/students/${ST}/channel/running-lesson`, 'guardian')).json().running;
  beforeEach(() => vi.setSystemTime(new Date('2026-12-18T10:40:00Z')));

  it('the teacher who dropped: the way back while the student is inside', async () => {
    const dropped = { ...ROOM, people: [{ ...TEACHER_IN, left_at: LEFT }, STUDENT_IN] };
    h.lessons.liveOfStudent.mockResolvedValue([dropped]);
    expect(await teacherRead()).toEqual({
      lesson_id: L1, started_at: TEACHER_IN.entered_at, ends_at: LESSON.ends_at, inside: false,
    });
  });

  it('a teacher login that never reached the room: can_join false, in the chat list too', async () => {
    h.lessons.liveOfStudent.mockResolvedValue([{ ...ROOM, people: [SUB, STUDENT_IN] }]);
    expect(await teacherRead()).toMatchObject({ lesson_id: L1, can_join: false });
    h.lessons.liveOfTeacher.mockResolvedValue([{ ...ROOM, people: [SUB, STUDENT_IN] }]);
    const list = await h.call('GET', '/teachers/me/running-lessons', 'teacher');
    expect(list.json().items[0]).toMatchObject({ student_id: ST, can_join: false });
  });

  it('the family: refused when nobody of it came, back by a sent link or its own login', async () => {
    h.lessons.liveOfStudent.mockResolvedValue([{ ...ROOM, people: [TEACHER_IN] }]);
    expect(await familyRead()).toMatchObject({ inside: false, can_join: false });
    const gone = { ...STUDENT_IN, left_at: LEFT, link: SENT };
    h.lessons.liveOfStudent.mockResolvedValue([{ ...ROOM, people: [TEACHER_IN, gone] }]);
    expect(await familyRead()).not.toHaveProperty('can_join');
    const mine = { ...TEACHER_IN, role: 'guardian', user_id: 'p-g', left_at: LEFT };
    h.lessons.liveOfStudent.mockResolvedValue([{ ...ROOM, people: [TEACHER_IN, mine] }]);
    expect(await familyRead()).not.toHaveProperty('can_join');
  });

  it('nobody of the other side inside: can_join false for the one still in', async () => {
    h.lessons.liveOfStudent.mockResolvedValue([{ ...ROOM, people: [TEACHER_IN] }]);
    expect(await teacherRead()).toMatchObject({ inside: true, can_join: false });
  });
});
