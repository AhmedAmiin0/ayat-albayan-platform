import { BOARD_TOPIC, type BoardMessage } from '@ab/shared/board';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  connectBoard,
  decodeBoard,
  encodeBoard,
  type BoardPacket,
  type BoardPresence,
  type BoardTransport,
} from '..';
import type { Drawer } from '../../model';
import { createBoardStore } from '../../store';

interface Member {
  who: Drawer;
  listeners: Set<(packet: BoardPacket) => void>;
  peers: Set<(event: BoardPresence) => void>;
}

/** A guardian's token has canPublishData false: what it sends never leaves the phone. */
const publishes = (who: Drawer): boolean => who.role !== 'guardian';

/**
 * Everyone in one room: a packet reaches the others (or only `to`), never the sender. The others
 * hear `joined` as the newcomer joins, before it listens (LiveKit ParticipantConnected).
 */
function memoryRoom() {
  const members: Member[] = [];
  const sent: { from: string; to?: string[]; msg: BoardMessage | null }[] = [];
  const join = (who: Drawer): BoardTransport => {
    const me: Member = { who, listeners: new Set(), peers: new Set() };
    members.forEach((m) => m.peers.forEach((l) => l({ t: 'joined', who })));
    members.push(me);
    return {
      presence: (listener) => {
        members.filter((m) => m !== me).forEach((m) => listener({ t: 'here', who: m.who }));
        me.peers.add(listener);
        return () => void me.peers.delete(listener);
      },
      send: (bytes, to) => {
        if (!publishes(who)) return;
        sent.push({ from: who.identity, msg: decodeBoard(bytes), ...(to && { to }) });
        const reaches = (m: Member) => m !== me && (!to || to.includes(m.who.identity));
        members
          .filter(reaches)
          .forEach((m) => m.listeners.forEach((l) => l({ bytes, topic: BOARD_TOPIC, from: who })));
      },
      listen: (listener) => {
        me.listeners.add(listener);
        return () => void me.listeners.delete(listener);
      },
    };
  };
  return { join, sent };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('the board on the room', () => {
  it('a phone stroke reaches the web at the same 0–1 points', () => {
    const room = memoryRoom();
    const web = createBoardStore({ identity: 't', role: 'teacher' });
    const phone = createBoardStore({ identity: 'a', role: 'assistant' });
    connectBoard(web, room.join(web.me));
    connectBoard(phone, room.join(phone.me));
    phone.pen.begin(0.25, 0.5);
    phone.pen.extend(0.75, 0.5);
    phone.pen.end();
    expect(web.view.getState().board.strokes[0]?.pts).toEqual([0.25, 0.5, 0.75, 0.5]);
  });

  it('a late joiner asks once and gets the board from whoever holds it, alone', () => {
    const room = memoryRoom();
    const teacher = createBoardStore({ identity: 't', role: 'teacher' });
    connectBoard(teacher, room.join(teacher.me));
    teacher.setOpen(true);
    const late = createBoardStore({ identity: 's', role: 'guest' });
    connectBoard(late, room.join(late.me));
    expect(late.view.getState().board.open).toBe(true);
    expect(room.sent.at(-1)).toMatchObject({ from: 't', to: ['s'], msg: { t: 'sync' } });
  });

  it('a guardian who joins after the board opened gets it unasked from its holder', () => {
    vi.useFakeTimers();
    const room = memoryRoom();
    const teacher = createBoardStore({ identity: 't', role: 'teacher' });
    const offTeacher = connectBoard(teacher, room.join(teacher.me));
    teacher.setOpen(true);
    const guardian = createBoardStore({ identity: 'g', role: 'guardian' });
    const offGuardian = connectBoard(guardian, room.join(guardian.me));
    vi.advanceTimersByTime(3000);
    expect(guardian.view.getState().board.open).toBe(true);
    expect(room.sent.filter((s) => s.from === 'g')).toEqual([]);
    offTeacher();
    offGuardian();
  });

  it('only the holder sends the board to a newcomer; a guest seat holding strokes does not', () => {
    vi.useFakeTimers();
    const room = memoryRoom();
    const teacher = createBoardStore({ identity: 't', role: 'teacher' });
    const student = createBoardStore({ identity: 's', role: 'guest' });
    const offs = [
      connectBoard(teacher, room.join(teacher.me)),
      connectBoard(student, room.join(student.me)),
    ];
    teacher.setOpen(true);
    teacher.setStudentsCanDraw(true);
    student.pen.begin(0.1, 0.1);
    student.pen.end();
    const guardian = createBoardStore({ identity: 'g', role: 'guardian' });
    offs.push(connectBoard(guardian, room.join(guardian.me)));
    vi.advanceTimersByTime(10_000);
    const toNewcomer = room.sent.filter((s) => s.to?.includes('g'));
    expect(toNewcomer.length).toBeGreaterThan(0);
    expect(toNewcomer.every((s) => s.from === 't')).toBe(true);
    offs.forEach((off) => off());
  });

  it('ignores other topics and broken bytes; the disconnect stops both ways', () => {
    const room = memoryRoom();
    const phone = createBoardStore({ identity: 't', role: 'teacher' });
    let hear: (packet: BoardPacket) => void = () => undefined;
    const transport = room.join(phone.me);
    const off = connectBoard(phone, {
      ...transport,
      listen: (l) => ((hear = l), () => undefined),
    });
    const from = { identity: 'x', role: 'teacher' as const };
    hear({ bytes: encodeBoard({ t: 'open', open: true }), topic: 'mushaf', from });
    hear({ bytes: new TextEncoder().encode('{nope'), topic: BOARD_TOPIC, from });
    expect(phone.view.getState().board.open).toBe(false);
    off();
    const before = room.sent.length;
    phone.setOpen(true);
    expect(room.sent).toHaveLength(before);
  });
});
