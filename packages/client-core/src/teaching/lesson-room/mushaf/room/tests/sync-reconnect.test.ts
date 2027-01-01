import { MUSHAF_MESSAGE_MAX_BYTES, MUSHAF_SYNC_MAX_BYTES } from '@ab/shared/mushaf';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MushafSender, MushafState } from '../../model';
import { createMushafStore, type MushafStore } from '../../store';
import { aClassroom } from '../../testing/mushaf-classroom';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { connectMushaf } from '../connect-mushaf';
import { createMemoryMushafRoom } from '../mushaf-room.memory.adapter';
import { mushafRoomOver } from '../mushaf-room-over';
import type { MushafTransport } from '../mushaf-room.port';

const GUARDIAN: MushafSender = { identity: 'guardian-1', role: 'guardian' };
const page = (m: MushafStore) => {
  const s: MushafState = m.state.getState();
  return { open: s.open, page: s.page, marks: s.marks };
};
/** A transport that never reports a join (livekit-client before 2.25 can drop the event). */
const deafToJoins = (t: MushafTransport): MushafTransport => ({
  ...t,
  presence: (listener) =>
    t.presence((event) => {
      if (event.t !== 'joined') listener(event);
    }),
});
const TAUGHT = { open: true, page: 6, marks: { '2:6:1': 'mistake' } };

/** The teacher's first moves right after the room says connected again. */
function teach(teacher: MushafStore): void {
  vi.advanceTimersByTime(300);
  teacher.open(5);
  teacher.goto(6);
  teacher.mark('2:6:1', 'mistake');
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('mushaf sync: the teacher reconnects and the first seconds are lost', () => {
  it.each([1, 3, 8])('lost for %i s: the student and the guardian end with the page', (s) => {
    const { join, rejoin } = aClassroom();
    const teacher = join(TEACHER);
    const student = join(STUDENT);
    const guardian = join(GUARDIAN);
    rejoin(teacher, s * 1000);
    teach(teacher);
    expect(page(student)).toEqual({ open: false, page: 1, marks: {} });
    vi.advanceTimersByTime(11_000);
    expect(page(student)).toEqual(TAUGHT);
    expect(page(guardian)).toEqual(TAUGHT);
  });

  it('a student who arrives while the teacher still loses packets gets the page', () => {
    const { join, rejoin } = aClassroom();
    const teacher = join(TEACHER);
    rejoin(teacher, 3000);
    teach(teacher);
    vi.advanceTimersByTime(1000);
    const student = join(STUDENT);
    const guardian = join(GUARDIAN);
    vi.advanceTimersByTime(11_000);
    expect(page(student)).toEqual(TAUGHT);
    expect(page(guardian)).toEqual(TAUGHT);
  });

  it('a guardian whose join the teacher never hears gets the page from the repeats', () => {
    const room = createMemoryMushafRoom();
    const teacher = createMushafStore(TEACHER);
    const over = (t: MushafTransport) => mushafRoomOver(deafToJoins(t));
    connectMushaf(teacher, room.join(TEACHER, { lostForMs: 3000, over }));
    teach(teacher);
    vi.advanceTimersByTime(1000);
    const guardian = createMushafStore(GUARDIAN);
    connectMushaf(guardian, room.join(GUARDIAN));
    vi.advanceTimersByTime(11_000);
    expect(page(guardian)).toEqual(TAUGHT);
  });

  it('packets stay in their budgets and an idle room sends nothing after the last repeat', () => {
    const { join, rejoin, room } = aClassroom();
    const teacher = join(TEACHER);
    join(STUDENT);
    join(GUARDIAN);
    rejoin(teacher, 1000);
    teach(teacher);
    vi.advanceTimersByTime(11_000);
    const settled = room.stats();
    vi.advanceTimersByTime(120_000);
    expect(room.stats().packets).toBe(settled.packets);
    expect(settled.maxBytes).toBeLessThanOrEqual(MUSHAF_SYNC_MAX_BYTES);
    expect(settled.maxLiveBytes).toBeLessThanOrEqual(MUSHAF_MESSAGE_MAX_BYTES);
  });

  it('repeats a few times only: at once, after about 3 s and after about 10 s', () => {
    const { join, rejoin, room } = aClassroom();
    const teacher = join(TEACHER);
    join(STUDENT);
    const before = room.stats().packets;
    rejoin(teacher);
    const syncs = () => room.stats().packets - before;
    expect(syncs()).toBe(1);
    vi.advanceTimersByTime(2900);
    expect(syncs()).toBe(1);
    vi.advanceTimersByTime(200);
    expect(syncs()).toBe(2);
    vi.advanceTimersByTime(7000);
    expect(syncs()).toBe(3);
    vi.advanceTimersByTime(60_000);
    expect(syncs()).toBe(3);
  });
});
