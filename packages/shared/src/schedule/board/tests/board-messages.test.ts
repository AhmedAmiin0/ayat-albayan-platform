import { describe, expect, it } from 'vitest';
import { aStroke } from '../../../testing';
import { boardMessage, PEN_COLORS, type BoardMessage } from '..';

const stroke = aStroke().id('s1').color('lapis').build();
const parse = (v: unknown) => boardMessage.safeParse(v);

/** Every message the web room sends today (its own round-trip test's fixtures). */
const WEB_TODAY: BoardMessage[] = [
  { t: 'draw', stroke },
  { t: 'undo', id: 's1' },
  { t: 'clear' },
  { t: 'perm', studentsCanDraw: true },
  { t: 'open', open: false },
  { t: 'sync-request' },
  { t: 'allow', who: 'guest-1', allow: true },
  {
    t: 'sync',
    strokes: [stroke, aStroke().id('s2').build()],
    studentsCanDraw: false,
    open: true,
    allowed: ['guest-1'],
  },
];

describe('board messages', () => {
  it('parses every message today’s web room sends, unchanged', () => {
    for (const msg of WEB_TODAY) expect(parse(JSON.parse(JSON.stringify(msg))).data).toEqual(msg);
  });

  it('keeps the five pen colours as theme token names', () => {
    expect(PEN_COLORS).toEqual(['ink', 'lapis', 'cinnabar', 'saffron', 'gold']);
  });

  it('a sync from an older client (no `allowed`) reads as nobody allowed by name', () => {
    const old = { t: 'sync', strokes: [], studentsCanDraw: true, open: true };
    expect(parse(old).data).toEqual({ ...old, allowed: [] });
  });

  it('counts the tries of a request, and marks the part of a board', () => {
    const again = { t: 'sync-request', tries: 1 };
    const flags = { studentsCanDraw: false, open: true, allowed: [] };
    const part = { t: 'sync', strokes: [stroke], ...flags, partial: true };
    expect([again, part].map((msg) => parse(msg).data)).toEqual([again, part]);
    expect(parse({ t: 'sync-request', tries: -1 }).success).toBe(false);
  });

  it('drops keys it does not know instead of refusing the message', () => {
    expect(parse({ t: 'clear', extra: 1 }).data).toEqual({ t: 'clear' });
  });

  it('refuses malformed messages', () => {
    const bad: unknown[] = [
      { t: 'nope' },
      [1, 2],
      { t: 'undo' },
      { t: 'perm', studentsCanDraw: 'yes' },
      { t: 'open' },
      { t: 'draw', stroke: { ...stroke, color: 'pink' } },
      { t: 'draw', stroke: { ...stroke, pts: [0.1, 2] } },
      { t: 'draw', stroke: { ...stroke, pts: [0.1] } },
      { t: 'draw', stroke: { ...stroke, erase: 1 } },
      { t: 'draw', stroke: { ...stroke, width: -0.1 } },
      { t: 'sync', strokes: [{}], studentsCanDraw: false, open: false },
      { t: 'sync', strokes: 'x', studentsCanDraw: false, open: false },
      { t: 'sync', strokes: [], studentsCanDraw: false, open: false, allowed: [1] },
      { t: 'sync', strokes: [], studentsCanDraw: false, open: false, allowed: null },
      { t: 'allow', who: 'g' },
      { t: 'allow', allow: true },
    ];
    for (const v of bad) expect(parse(v).success).toBe(false);
  });
});
