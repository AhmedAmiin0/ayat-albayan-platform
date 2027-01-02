import { BOARD_SYNC_MAX_BYTES, type BoardMessage, type Stroke } from '@ab/shared/board';
import { aStroke } from '@ab/shared/testing';
import { describe, expect, it } from 'vitest';
import {
  boardReducer,
  EMPTY_BOARD,
  shouldAnswerSync,
  strokeMessages,
  syncMessages,
  type BoardInput,
} from '..';

const stroke = (id: string, by: string, pts = [0.1, 0.1]) =>
  aStroke().id(id).by(by).pts(pts).build();
const teacher: BoardInput['from'] = { identity: 't', role: 'teacher' };
const guest: BoardInput['from'] = { identity: 'g', role: 'guest' };
const strokes = [stroke('g1', 'g'), stroke('t1', 't')];
const msg: BoardMessage = { t: 'sync', strokes, studentsCanDraw: true, open: true, allowed: ['g'] };

describe('sync answers', () => {
  it('merge by id (the longer copy wins, idempotent); flags only from the staff', () => {
    const mine = boardReducer(EMPTY_BOARD, {
      msg: { t: 'draw', stroke: stroke('t1', 't') },
      from: teacher,
    });
    const longer: BoardMessage = {
      ...msg,
      strokes: [stroke('t1', 't', [0.1, 0.1, 0.2, 0.2]), stroke('a1', 'a')],
    };
    const once = boardReducer(mine, { msg: longer, from: teacher });
    expect(once.strokes.map((x) => [x.id, x.pts.length])).toEqual([
      ['t1', 4],
      ['a1', 2],
    ]);
    expect(once).toMatchObject({ studentsCanDraw: true, open: true, allowed: ['g'] });
    expect(boardReducer(once, { msg: longer, from: teacher }).strokes).toHaveLength(2);
  });

  it('from a family seat without the grant: dropped, strokes and flags alike', () => {
    expect(boardReducer(EMPTY_BOARD, { msg, from: guest })).toBe(EMPTY_BOARD);
    expect(boardReducer(EMPTY_BOARD, { msg, from: { identity: 'z', role: null } })).toBe(
      EMPTY_BOARD,
    );
  });

  it('from an allowed family seat: its own strokes only, the flags stay the staff’s', () => {
    const s = boardReducer({ ...EMPTY_BOARD, allowed: ['g'] }, { msg, from: guest });
    expect(s.strokes.map((x) => x.id)).toEqual(['g1']);
    expect(s).toMatchObject({ studentsCanDraw: false, open: false });
  });

  it('another family seat that is not the allowed one: dropped', () => {
    const state = { ...EMPTY_BOARD, allowed: ['g'] };
    expect(boardReducer(state, { msg, from: { identity: 'g2', role: 'guardian' } })).toBe(state);
  });
});

describe('the sender’s own strokes again', () => {
  const again = (...own: Stroke[]): BoardMessage => ({ t: 'strokes', strokes: own });
  const line = stroke('t1', 't', [0.1, 0.1, 0.2, 0.2]);
  const held = { ...EMPTY_BOARD, open: true, studentsCanDraw: true, allowed: ['g'] };

  it('a whole stroke replaces the part that arrived; the flags stay as they are', () => {
    const part = { ...held, strokes: [stroke('t1', 't', [0.2, 0.2]), stroke('g1', 'g')] };
    expect(boardReducer(part, { msg: again(line), from: teacher })).toEqual({
      ...held,
      strokes: [line, stroke('g1', 'g')],
    });
  });

  it('one that is here as long, or longer, stays as it is', () => {
    const whole = { ...held, strokes: [line] };
    expect(boardReducer(whole, { msg: again(line), from: teacher })).toEqual(whole);
    const shorter = again(stroke('t1', 't', [0.1, 0.1]));
    expect(boardReducer(whole, { msg: shorter, from: teacher })).toEqual(whole);
  });

  it('one that was lost goes before the next of the sender’s that arrived, or last', () => {
    const [t2, t3, t4] = [stroke('t2', 't'), stroke('t3', 't'), stroke('t4', 't')];
    const arrived = { ...held, strokes: [stroke('g1', 'g'), line, t3] };
    const now = boardReducer(arrived, { msg: again(line, t2, t3, t4), from: teacher });
    expect(now.strokes.map((s) => s.id)).toEqual(['g1', 't1', 't2', 't3', 't4']);
  });

  it('only from one who may draw, and only what that one signed', () => {
    const own = again(stroke('g1', 'g'), line);
    expect(boardReducer(EMPTY_BOARD, { msg: own, from: guest })).toBe(EMPTY_BOARD);
    expect(boardReducer(held, { msg: own, from: guest }).strokes).toEqual([stroke('g1', 'g')]);
    expect(boardReducer(held, { msg: own, from: teacher }).strokes).toEqual([line]);
  });

  it('split like a sync; no strokes, no message', () => {
    expect(strokeMessages([])).toEqual([]);
    expect(strokeMessages([line, stroke('t2', 't')], 100)).toEqual([
      again(line),
      again(stroke('t2', 't')),
    ]);
  });
});

describe('syncMessages', () => {
  it('an empty board still syncs its flags in one message', () => {
    expect(syncMessages({ ...EMPTY_BOARD, open: true })).toEqual([
      { t: 'sync', strokes: [], studentsCanDraw: false, open: true, allowed: [] },
    ]);
  });

  it('a busy board splits under the size limit, every stroke once, in order', () => {
    const many = Array.from({ length: 60 }, (_, i) => aStroke().id(`s${i}`).long(120).build());
    const msgs = syncMessages({ ...EMPTY_BOARD, strokes: many, studentsCanDraw: true });
    expect(msgs.length).toBeGreaterThan(1);
    for (const m of msgs) {
      expect(JSON.stringify(m).length).toBeLessThan(BOARD_SYNC_MAX_BYTES + 500);
      expect(m).toMatchObject({ studentsCanDraw: true, open: false });
    }
    const ids = msgs.flatMap((m) => (m.t === 'sync' ? m.strokes.map((s) => s.id) : []));
    expect(ids).toEqual(many.map((s) => s.id));
  });

  it('a stroke bigger than the limit goes alone', () => {
    const huge = aStroke().id('h').long(50).build();
    const msgs = syncMessages(
      { ...EMPTY_BOARD, strokes: [stroke('a', 't'), huge, stroke('b', 't')] },
      100,
    );
    expect(msgs.map((m) => (m.t === 'sync' ? m.strokes.length : 0))).toEqual([1, 1, 1]);
  });
});

describe('shouldAnswerSync', () => {
  it('anyone with strokes answers; the staff also for the flags; an empty board is quiet', () => {
    expect(shouldAnswerSync(EMPTY_BOARD, 'teacher')).toBe(false);
    expect(shouldAnswerSync({ ...EMPTY_BOARD, open: true }, 'teacher')).toBe(true);
    expect(shouldAnswerSync({ ...EMPTY_BOARD, open: true }, 'guest')).toBe(false);
    expect(shouldAnswerSync({ ...EMPTY_BOARD, allowed: ['g'] }, 'assistant')).toBe(true);
    expect(shouldAnswerSync({ ...EMPTY_BOARD, studentsCanDraw: true }, 'admin')).toBe(true);
    expect(shouldAnswerSync({ ...EMPTY_BOARD, strokes: [stroke('t1', 't')] }, 'guest')).toBe(true);
  });
});
