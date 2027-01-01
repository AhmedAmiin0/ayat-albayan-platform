import { BOARD_TOPIC } from '@ab/shared/board';
import { describe, expect, it } from 'vitest';
import { connectBoard, encodeBoard, type BoardPacket } from '..';
import { createBoardStore } from '../../store';
import { memoryRoom } from './board-memory-room';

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
