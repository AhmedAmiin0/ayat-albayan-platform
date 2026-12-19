import type { BoardMessage } from '@ab/shared/board';
import { aStroke } from '@ab/shared/testing';
import { describe, expect, it } from 'vitest';
import { createBoardStore, type BoardStore } from '..';
import type { Drawer } from '../../model';

const teacher: Drawer = { identity: 't', role: 'teacher' };
const guardian: Drawer = { identity: 'p', role: 'guardian' };

function wired(me: Drawer): { board: BoardStore; out: BoardMessage[] } {
  const board = createBoardStore(me);
  const out: BoardMessage[] = [];
  board.onSend((msg) => out.push(msg));
  return { board, out };
}

const strokes = (board: BoardStore) => board.view.getState().board.strokes;

describe('board store', () => {
  it('the teacher opens, clears and lets students draw; each goes out', () => {
    const { board, out } = wired(teacher);
    board.setOpen(true);
    board.setStudentsCanDraw(true);
    board.allow('p', true);
    board.clear();
    expect(out.map((m) => m.t)).toEqual(['open', 'perm', 'allow', 'clear']);
    expect(board.view.getState().board).toMatchObject({
      open: true,
      studentsCanDraw: true,
      allowed: ['p'],
    });
  });

  it('a family seat’s refused action neither applies nor goes out', () => {
    const { board, out } = wired(guardian);
    board.setOpen(true);
    board.clear();
    board.pen.begin(0.1, 0.1);
    board.pen.end();
    expect(out).toEqual([]);
    expect(board.view.getState().board.open).toBe(false);
    expect(strokes(board)).toEqual([]);
  });

  it('undo takes back this viewer’s newest stroke only', () => {
    const { board, out } = wired(teacher);
    board.receive({
      msg: { t: 'draw', stroke: aStroke().id('x').by('a').build() },
      from: { identity: 'a', role: 'assistant' },
    });
    board.pen.begin(0.2, 0.2);
    board.pen.end();
    board.undo();
    expect(strokes(board).map((s) => s.id)).toEqual(['x']);
    expect(out.at(-1)?.t).toBe('undo');
    board.undo();
    expect(out.filter((m) => m.t === 'undo')).toHaveLength(1);
  });

  it('a colour picks the pen again after the eraser', () => {
    const { board } = wired(teacher);
    board.setTool('eraser');
    board.setColor('cinnabar');
    expect(board.view.getState()).toMatchObject({ tool: 'pen', color: 'cinnabar' });
  });
});

describe('board pen', () => {
  it('draws at once and sends the points in batches of 8, the rest on lift', () => {
    const { board, out } = wired(teacher);
    board.pen.begin(0, 0);
    for (let i = 1; i <= 9; i += 1) board.pen.extend(i / 10, i / 10);
    expect(strokes(board)[0]?.pts).toHaveLength(20);
    expect(out).toHaveLength(1);
    board.pen.end();
    const sent = out.flatMap((m) => (m.t === 'draw' ? m.stroke.pts : []));
    expect(sent).toEqual(strokes(board)[0]?.pts);
    expect(new Set(out.map((m) => (m.t === 'draw' ? m.stroke.id : '')))).toHaveProperty('size', 1);
  });

  it('the eraser draws a wide erasing stroke in the paper colour', () => {
    const { board } = wired(teacher);
    board.setTool('eraser');
    board.pen.begin(0.5, 0.5);
    board.pen.end();
    expect(strokes(board)[0]).toMatchObject({ erase: true, width: 0.03 });
  });

  it('moving without a stroke started does nothing', () => {
    const { board, out } = wired(teacher);
    board.pen.extend(0.1, 0.1);
    board.pen.end();
    expect(out).toEqual([]);
  });
});
