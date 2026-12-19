import { BOARD_TOPIC, type BoardMessage } from '@ab/shared/board';
import { describe, expect, it } from 'vitest';
import { connectBoard, decodeBoard, encodeBoard, type BoardPacket, type BoardTransport } from '..';
import type { Drawer } from '../../model';
import { createBoardStore } from '../../store';

interface Member {
  who: Drawer;
  listeners: Set<(packet: BoardPacket) => void>;
}

/** Everyone in one room: a packet reaches the others (or only `to`), never the sender. */
function memoryRoom() {
  const members: Member[] = [];
  const sent: { from: string; to?: string[]; msg: BoardMessage | null }[] = [];
  const join = (who: Drawer): BoardTransport => {
    const me: Member = { who, listeners: new Set() };
    members.push(me);
    return {
      send: (bytes, to) => {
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
    const late = createBoardStore({ identity: 'g', role: 'guardian' });
    connectBoard(late, room.join(late.me));
    expect(late.view.getState().board.open).toBe(true);
    expect(room.sent.at(-1)).toMatchObject({ from: 't', to: ['g'], msg: { t: 'sync' } });
  });

  it('ignores other topics and broken bytes; the disconnect stops both ways', () => {
    const room = memoryRoom();
    const phone = createBoardStore({ identity: 't', role: 'teacher' });
    let hear: (packet: BoardPacket) => void = () => undefined;
    const transport = room.join(phone.me);
    const off = connectBoard(phone, {
      send: transport.send,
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
