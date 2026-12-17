import { MUSHAF_TOPIC, type MushafMessage } from '@ab/shared/mushaf';
import { describe, expect, it, vi } from 'vitest';
import { STUDENT, TEACHER, ADMIN } from '../../testing/mushaf-state.builder';
import { createMemoryMushafRoom } from '../mushaf-room.memory.adapter';

const bytes = (s: string) => new TextEncoder().encode(s);
const goto: MushafMessage = { t: 'goto', p: 2 };

describe('memory mushaf room', () => {
  it('delivers to everyone else with the sender from the transport', () => {
    const room = createMemoryMushafRoom();
    const [t, s, a] = [room.join(TEACHER), room.join(STUDENT), room.join(ADMIN)];
    const [heardT, heardS, heardA] = [vi.fn(), vi.fn(), vi.fn()];
    t.subscribe(heardT);
    s.subscribe(heardS);
    a.subscribe(heardA);
    t.send(goto);
    expect(heardT).not.toHaveBeenCalled();
    expect(heardS).toHaveBeenCalledWith(goto, TEACHER);
    expect(heardA).toHaveBeenCalledWith(goto, TEACHER);
  });

  it('limits a packet to `to` and stops after unsubscribe', () => {
    const room = createMemoryMushafRoom();
    const [t, s, a] = [room.join(TEACHER), room.join(STUDENT), room.join(ADMIN)];
    const [heardS, heardA] = [vi.fn(), vi.fn()];
    const off = s.subscribe(heardS);
    a.subscribe(heardA);
    t.send(goto, [STUDENT.identity]);
    expect(heardS).toHaveBeenCalledOnce();
    expect(heardA).not.toHaveBeenCalled();
    off();
    t.send(goto);
    expect(heardS).toHaveBeenCalledOnce();
  });

  it('drops injected packets that are broken or on another topic, and counts sizes', () => {
    const room = createMemoryMushafRoom();
    const s = room.join(STUDENT);
    const heard = vi.fn();
    s.subscribe(heard);
    room.inject({ bytes: bytes('not json'), topic: MUSHAF_TOPIC, from: TEACHER });
    room.inject({ bytes: bytes('{"t":"goto","p":3}'), topic: 'board', from: TEACHER });
    expect(heard).not.toHaveBeenCalled();
    room.inject({ bytes: bytes('{"t":"goto","p":3}'), topic: MUSHAF_TOPIC, from: TEACHER });
    expect(heard).toHaveBeenCalledWith({ t: 'goto', p: 3 }, TEACHER);
    room.join(TEACHER).send(goto);
    expect(room.stats()).toEqual({ packets: 1, maxBytes: 18, maxLiveBytes: 18 });
  });
});
