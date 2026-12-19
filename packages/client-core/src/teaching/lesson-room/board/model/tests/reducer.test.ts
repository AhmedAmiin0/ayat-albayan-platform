import type { BoardMessage } from '@ab/shared/board';
import { aStroke } from '@ab/shared/testing';
import { describe, expect, it } from 'vitest';
import { boardReducer, EMPTY_BOARD, type BoardInput, type BoardState } from '..';

const stroke = (id: string, by: string, pts = [0.1, 0.1]) =>
  aStroke().id(id).by(by).pts(pts).build();
const teacher: BoardInput['from'] = { identity: 't', role: 'teacher' };
const guest: BoardInput['from'] = { identity: 'g', role: 'guest' };
const assistant: BoardInput['from'] = { identity: 'a', role: 'assistant' };
const run = (state: BoardState, ...inputs: BoardInput[]) => inputs.reduce(boardReducer, state);
const draw = (s: ReturnType<typeof stroke>): BoardMessage => ({ t: 'draw', stroke: s });

describe('boardReducer', () => {
  it('adds a stroke, then appends the points of the same id', () => {
    const s = run(
      EMPTY_BOARD,
      { msg: draw(stroke('t1', 't', [0.1, 0.1])), from: teacher },
      { msg: draw(stroke('t1', 't', [0.2, 0.2, 0.3, 0.3])), from: teacher },
    );
    expect(s.strokes).toHaveLength(1);
    expect(s.strokes[0]?.pts).toEqual([0.1, 0.1, 0.2, 0.2, 0.3, 0.3]);
  });

  it('refuses a family stroke until allowed, and a stroke signed by someone else', () => {
    const msg = draw(stroke('g1', 'g'));
    expect(run(EMPTY_BOARD, { msg, from: guest }).strokes).toHaveLength(0);
    const perm: BoardInput = { msg: { t: 'perm', studentsCanDraw: true }, from: teacher };
    const allowed = run(EMPTY_BOARD, perm, { msg, from: guest });
    expect(allowed.strokes).toHaveLength(1);
    expect(run(EMPTY_BOARD, { msg: draw(stroke('x', 'g')), from: teacher }).strokes).toHaveLength(
      0,
    );
    const hijack = run(allowed, { msg: draw(stroke('g1', 't', [0.9, 0.9])), from: teacher });
    expect(hijack.strokes[0]?.pts).toEqual([0.1, 0.1]);
  });

  it('a guardian draws only with «كل الطلاب» or when allowed by name', () => {
    const guardian: BoardInput['from'] = { identity: 'p', role: 'guardian' };
    const msg = draw(stroke('p1', 'p'));
    expect(run(EMPTY_BOARD, { msg, from: guardian }).strokes).toHaveLength(0);
    const all = { ...EMPTY_BOARD, studentsCanDraw: true };
    expect(run(all, { msg, from: guardian }).strokes).toHaveLength(1);
    const one = { ...EMPTY_BOARD, allowed: ['p'] };
    expect(run(one, { msg, from: guardian }).strokes).toHaveLength(1);
  });

  it('sales never draws, even with every student allowed', () => {
    const sales: BoardInput['from'] = { identity: 's', role: 'sales' };
    const all = { ...EMPTY_BOARD, studentsCanDraw: true, allowed: ['s'] };
    expect(run(all, { msg: draw(stroke('s1', 's')), from: sales })).toBe(all);
  });

  it('undo removes only the sender’s own stroke', () => {
    const s = run(EMPTY_BOARD, { msg: draw(stroke('t1', 't')), from: teacher });
    expect(run(s, { msg: { t: 'undo', id: 't1' }, from: assistant })).toBe(s);
    expect(run(s, { msg: { t: 'undo', id: 't1' }, from: teacher }).strokes).toEqual([]);
  });

  it('clear and open belong to the staff; letting students draw to the teacher or admin', () => {
    const s = run(EMPTY_BOARD, { msg: draw(stroke('t1', 't')), from: teacher });
    const admin: BoardInput['from'] = { identity: 'x', role: 'admin' };
    const perm: BoardMessage = { t: 'perm', studentsCanDraw: true };
    expect(run(s, { msg: { t: 'clear' }, from: guest }).strokes).toHaveLength(1);
    expect(run(s, { msg: { t: 'clear' }, from: assistant }).strokes).toHaveLength(0);
    expect(run(s, { msg: { t: 'open', open: true }, from: guest }).open).toBe(false);
    expect(run(s, { msg: { t: 'open', open: true }, from: assistant }).open).toBe(true);
    expect(run(s, { msg: perm, from: assistant }).studentsCanDraw).toBe(false);
    expect(run(s, { msg: perm, from: admin }).studentsCanDraw).toBe(true);
  });

  it('«الكتابة على السبورة» lets one person draw and takes it back; only the staff decide', () => {
    const msg = draw(stroke('g1', 'g'));
    const allow = (on: boolean, by: BoardInput['from']): BoardInput => ({
      msg: { t: 'allow', who: 'g', allow: on },
      from: by,
    });
    expect(run(EMPTY_BOARD, allow(true, guest), { msg, from: guest }).strokes).toHaveLength(0);
    const allowed = run(EMPTY_BOARD, allow(true, assistant), allow(true, teacher));
    expect(allowed.allowed).toEqual(['g']);
    expect(run(allowed, { msg, from: guest }).strokes).toHaveLength(1);
    expect(run(allowed, { msg, from: { identity: 'g2', role: 'guest' } }).strokes).toHaveLength(0);
    const revoked = run(allowed, allow(false, teacher));
    expect(revoked.allowed).toEqual([]);
    expect(run(revoked, { msg, from: guest }).strokes).toHaveLength(0);
  });

  it('ignores sync-request (the room answers it)', () => {
    expect(run(EMPTY_BOARD, { msg: { t: 'sync-request' }, from: guest })).toBe(EMPTY_BOARD);
  });
});
