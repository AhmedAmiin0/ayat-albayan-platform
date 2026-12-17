import type { MushafMessage } from '@ab/shared/mushaf';
import { describe, expect, it, vi } from 'vitest';
import { ADMIN, STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { createMemoryMushafRoom } from '../mushaf-room.memory.adapter';

const GUARDIAN = { identity: 'guardian-1', role: 'guardian' } as const;
const ask: MushafMessage = { t: 'sync-request' };

describe('memory mushaf room: presence and what a token may send', () => {
  it('tells a new subscriber who is here, then who joins and leaves', () => {
    const room = createMemoryMushafRoom();
    room.join(TEACHER);
    const seen = vi.fn();
    room.join(STUDENT).presence(seen);
    room.join(ADMIN);
    room.leave(ADMIN.identity);
    expect(seen.mock.calls.map(([e]) => [e.t, e.who.identity])).toEqual([
      ['here', 'teacher-1'],
      ['joined', 'admin-1'],
      ['left', 'admin-1'],
    ]);
  });

  it('stops telling after the unsubscribe, and a left member hears nothing more', () => {
    const room = createMemoryMushafRoom();
    const student = room.join(STUDENT);
    const seen = vi.fn();
    const heard = vi.fn();
    const off = student.presence(seen);
    student.subscribe(heard);
    off();
    const teacher = room.join(TEACHER);
    room.leave(STUDENT.identity);
    teacher.send({ t: 'goto', p: 2 });
    expect(seen).not.toHaveBeenCalled();
    expect(heard).not.toHaveBeenCalled();
  });

  it('drops what a guardian sends: their token cannot publish data', () => {
    const room = createMemoryMushafRoom();
    const heard = vi.fn();
    room.join(TEACHER).subscribe(heard);
    room.join(GUARDIAN).send(ask);
    expect(heard).not.toHaveBeenCalled();
    expect(room.stats().packets).toBe(0);
    expect(room.sent()).toEqual([]);
  });

  it('records each packet with its sender, recipients and message', () => {
    const room = createMemoryMushafRoom();
    room.join(TEACHER).send({ t: 'goto', p: 2 }, ['student-1']);
    expect(room.sent()).toEqual([{ from: 'teacher-1', to: ['student-1'], msg: { t: 'goto', p: 2 } }]);
  });
});
