import { MUSHAF_TOPIC, type MushafMessage } from '@ab/shared/mushaf';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { syncMessages, viewPage, type MushafSender } from '../../model';
import { aClassroom } from '../../testing/mushaf-classroom';
import { ADMIN, STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { encodeMushaf } from '../mushaf-codec';

const GUARDIAN: MushafSender = { identity: 'guardian-1', role: 'guardian' };
const bytesOf = (msg: MushafMessage) => encodeMushaf(msg) ?? new Uint8Array();

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('mushaf sync: the repeats', () => {
  it('with a teacher and an admin, only the teacher sends the page: no flip-flop', () => {
    const { join, rejoin, room } = aClassroom();
    const teacher = join(TEACHER);
    const admin = join(ADMIN);
    const student = join(STUDENT);
    rejoin(teacher, 1000);
    rejoin(admin, 1000);
    vi.advanceTimersByTime(300);
    teacher.open(9);
    teacher.mark('2:9:1', 'note');
    const pages: number[] = [];
    student.state.subscribe((s) => pages.push(s.page));
    vi.advanceTimersByTime(11_000);
    const toStudent = room.sent().filter((p) => p.to?.includes(STUDENT.identity) ?? true);
    const syncers = new Set(toStudent.flatMap((p) => (p.msg?.t === 'sync' ? [p.from] : [])));
    expect([...syncers]).toEqual([TEACHER.identity]);
    expect(new Set(pages)).toEqual(new Set([9]));
    expect(admin.state.getState()).toMatchObject({ open: true, page: 9 });
  });

  it('a student who browses alone stays on his page, and nothing changes for him', () => {
    const { join, rejoin } = aClassroom();
    const teacher = join(TEACHER);
    teacher.open(3);
    teacher.setFollow(true);
    const student = join(STUDENT);
    student.goto(7);
    const before = student.state.getState();
    const fired = vi.fn();
    student.state.subscribe(fired);
    rejoin(teacher);
    vi.advanceTimersByTime(11_000);
    expect(fired).not.toHaveBeenCalled();
    expect(student.state.getState()).toBe(before);
    expect(viewPage(student.state.getState())).toBe(7);
  });

  it('a snapshot taken before the teacher opened and delivered late is put right', () => {
    const { join, rejoin } = aClassroom();
    const teacher = join(TEACHER);
    const student = join(STUDENT);
    rejoin(teacher);
    vi.advanceTimersByTime(300);
    const [stale] = syncMessages(teacher.state.getState());
    teacher.open(4);
    if (stale) student.receive(stale, TEACHER);
    expect(student.state.getState().open).toBe(false);
    vi.advanceTimersByTime(3000);
    expect(student.state.getState()).toMatchObject({ open: true, page: 4 });
  });

  it('a student who hears a live message for a page it lacks asks once', () => {
    const { join, room } = aClassroom();
    const teacher = join(TEACHER);
    const student = join(STUDENT);
    const guardian = join(GUARDIAN);
    teacher.open(4);
    teacher.mark('2:4:1', 'note');
    const missed: MushafMessage = { t: 'open', on: false, p: 4 };
    [student, guardian].forEach((m) => m.receive(missed, TEACHER));
    const live: MushafMessage[] = [
      { t: 'goto', p: 4 },
      { t: 'mark', w: '2:4:2', k: 'note' },
      { t: 'shade', a: '2:4', on: true },
    ];
    const before = room.sent().length;
    live.forEach((msg) => room.inject({ bytes: bytesOf(msg), topic: MUSHAF_TOPIC, from: TEACHER }));
    const asks = room
      .sent()
      .slice(before)
      .filter((p) => p.msg?.t === 'sync-request' && p.from !== TEACHER.identity);
    expect(asks.map((p) => p.from)).toEqual([STUDENT.identity]);
    expect(student.state.getState()).toMatchObject({ open: true, page: 4 });
    expect(student.state.getState().marks).toMatchObject({ '2:4:1': 'note' });
  });

  it('asks again only once the gap has passed', () => {
    const { join, room } = aClassroom();
    const teacher = join(TEACHER);
    const student = join(STUDENT);
    teacher.open(4);
    const lose = () => student.receive({ t: 'open', on: false, p: 4 }, TEACHER);
    const hear = () =>
      room.inject({ bytes: bytesOf({ t: 'goto', p: 4 }), topic: MUSHAF_TOPIC, from: TEACHER });
    const asks = () => room.sent().filter((p) => p.msg?.t === 'sync-request').length;
    const before = asks();
    lose();
    hear();
    lose();
    vi.advanceTimersByTime(2000);
    hear();
    expect(asks() - before).toBe(1);
    vi.advanceTimersByTime(1500);
    lose();
    hear();
    expect(asks() - before).toBe(2);
    expect(student.state.getState().open).toBe(true);
  });
});
