import { aStroke } from '@ab/shared/testing';
import { describe, expect, it } from 'vitest';
import { boardAnswer, boardReducer, EMPTY_BOARD, type BoardInput, type BoardState } from '..';

const TEACHER: BoardInput['from'] = { identity: 'z-teacher', role: 'teacher' };
const ASSISTANT: BoardInput['from'] = { identity: 'a-assistant', role: 'assistant' };
const ONE: BoardInput['from'] = { identity: 'one', role: 'guest' };
const TWO: BoardInput['from'] = { identity: 'two', role: 'guest' };

const by = (who: BoardInput['from'], id: string) => aStroke().id(id).by(who.identity).build();
const drawn: BoardState = {
  ...EMPTY_BOARD,
  open: true,
  strokes: [by(TEACHER, 't1'), by(ONE, 'o1'), by(TWO, 'w1')],
};
const answerOf = (me: BoardInput['from'], room: BoardInput['from'][], board = drawn) =>
  boardAnswer({ board, me, room, asker: TWO.identity }).flatMap((m) =>
    m.t === 'sync' ? [m.strokes.map((s) => s.id)] : [],
  );

describe('who answers a board request, and with what', () => {
  const room = [ONE, TWO, ASSISTANT, TEACHER];

  it('one staff seat with the whole board, the teacher before the others', () => {
    expect(answerOf(TEACHER, room)).toEqual([['t1', 'o1', 'w1']]);
    expect(answerOf(ASSISTANT, room)).toEqual([]);
    expect(answerOf(ONE, room)).toEqual([]);
  });

  it('an empty board too: the asker may still show what was cleared', () => {
    const cleared = boardReducer(drawn, { msg: { t: 'clear' }, from: TEACHER });
    expect(answerOf(TEACHER, room, cleared)).toEqual([[]]);
  });

  it('nobody is told a board is empty by a page that only just opened', () => {
    expect(answerOf(TEACHER, room, EMPTY_BOARD)).toEqual([]);
  });

  it('a request that was not answered goes to the next staff seat, then round again', () => {
    const answers = (tries: number) =>
      [TEACHER, ASSISTANT].filter(
        (me) => boardAnswer({ board: drawn, me, room, asker: TWO.identity, tries }).length > 0,
      );
    expect([0, 1, 2].map(answers)).toEqual([[TEACHER], [ASSISTANT], [TEACHER]]);
  });

  it('no staff seat but the asker: each holder its own strokes, all a receiver takes', () => {
    const teacherAsks = (me: BoardInput['from'], board = drawn) =>
      boardAnswer({ board, me, room: [ONE, TWO, TEACHER], asker: TEACHER.identity });
    expect(teacherAsks(ONE)).toMatchObject([{ t: 'sync', strokes: [{ id: 'o1' }] }]);
    expect(teacherAsks(TWO)).toMatchObject([{ t: 'sync', strokes: [{ id: 'w1' }] }]);
    expect(teacherAsks(ONE, EMPTY_BOARD)).toEqual([]);
  });
});

describe('a page that may not hold the whole board', () => {
  const opened: BoardState = { ...EMPTY_BOARD, open: true };
  const tells = (board: BoardState) =>
    boardAnswer({ board, me: TEACHER, room: [TEACHER, TWO], asker: TWO.identity });
  const shows = (board: BoardState) => {
    const asked = boardReducer(drawn, { msg: { t: 'sync-request' }, from: TWO });
    return tells(board).reduce((state, msg) => boardReducer(state, { msg, from: TEACHER }), asked);
  };

  it('takes nothing from the asker', () => {
    expect(tells(opened)).toMatchObject([{ t: 'sync', strokes: [], open: true, partial: true }]);
    expect(shows(opened).strokes).toHaveLength(3);
  });

  it('holds it once a staff seat told it the board, or cleared it', () => {
    const told = tells({ ...opened, whole: true }).reduce(
      (state, msg) => boardReducer(state, { msg, from: ASSISTANT }),
      EMPTY_BOARD,
    );
    const cleared = boardReducer(opened, { msg: { t: 'clear' }, from: ASSISTANT });
    expect([told, cleared].map((board) => shows(board).strokes)).toEqual([[], []]);
  });

  it('still does not after a part of it', () => {
    const [part] = tells(opened);
    const heard = part ? boardReducer(EMPTY_BOARD, { msg: part, from: ASSISTANT }) : EMPTY_BOARD;
    expect(shows(heard).strokes).toHaveLength(3);
  });
});

describe('a board asked for again after a drop', () => {
  const asked = boardReducer(drawn, { msg: { t: 'sync-request' }, from: TWO });
  const answerWith = (strokes: BoardState['strokes']): BoardInput['msg'] => ({
    t: 'sync',
    strokes,
    studentsCanDraw: false,
    open: true,
    allowed: [],
  });

  it('stays as it is until the answer, then loses what the staff no longer has', () => {
    expect(asked.strokes).toHaveLength(3);
    const answered = boardReducer(asked, { msg: answerWith([]), from: TEACHER });
    expect(answered.strokes).toEqual([]);
  });

  it('keeps what was drawn since it asked, and every part of the answer', () => {
    const since = boardReducer(
      { ...asked, studentsCanDraw: true },
      { msg: { t: 'draw', stroke: by(TWO, 'w2') }, from: TWO },
    );
    const parts = [[by(TEACHER, 't1')], [by(ONE, 'o1')]];
    const answered = parts.reduce<BoardState>(
      (state, strokes) => boardReducer(state, { msg: answerWith(strokes), from: TEACHER }),
      since,
    );
    expect(answered.strokes.map((s) => s.id)).toEqual(['w2', 't1', 'o1']);
  });

  it('keeps a stroke that went on growing while it waited', () => {
    const more = { ...by(TWO, 'w1'), pts: [0.2, 0.2, 0.3, 0.3] };
    const growing = boardReducer(
      { ...asked, studentsCanDraw: true },
      { msg: { t: 'draw', stroke: more }, from: TWO },
    );
    const msg = answerWith([by(TWO, 'w1')]);
    const answered = boardReducer(growing, { msg, from: TEACHER });
    expect(answered.strokes.map((s) => [s.id, s.pts.length])).toEqual([['w1', 6]]);
  });

  it('a family seat’s own strokes take nothing away', () => {
    const state = { ...asked, studentsCanDraw: true };
    const answered = boardReducer(state, { msg: answerWith([]), from: ONE });
    expect(answered.strokes).toHaveLength(3);
  });
});
