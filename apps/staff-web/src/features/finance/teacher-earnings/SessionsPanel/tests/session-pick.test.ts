import { describe, expect, it, vi } from 'vitest';
import { sessionPick } from '@/features/finance/teacher-earnings/SessionsPanel/session-pick';
import { SESSIONS } from '@/features/finance/teacher-earnings/fixtures';

const [a, b, c] = SESSIONS.map((s, i) => ({ ...s, id: `s${i}` }));
const keysOf = (fn: ReturnType<typeof vi.fn>, call: number) => [
  ...(fn.mock.calls[call]?.[0] ?? new Map()).keys(),
];

describe('sessionPick', () => {
  it('is undefined without a selection or a handler', () => {
    expect(sessionPick({ rows: [] })).toBeUndefined();
    expect(sessionPick({ selected: new Map(), rows: [] })).toBeUndefined();
  });

  it('ticks and unticks one row', () => {
    const onSelected = vi.fn();
    if (!a) throw new Error('fixture');
    sessionPick({ selected: new Map(), onSelected, rows: [a] })?.onToggle(a);
    expect(keysOf(onSelected, 0)).toEqual(['s0']);
    sessionPick({ selected: new Map([['s0', a]]), onSelected, rows: [a] })?.onToggle(a);
    expect(keysOf(onSelected, 1)).toEqual([]);
  });

  it('ticks or clears every given row and keeps the rest', () => {
    const onSelected = vi.fn();
    if (!a || !b || !c) throw new Error('fixture');
    const pick = sessionPick({ selected: new Map([['s2', c]]), onSelected, rows: [a, b] });
    pick?.onToggleAll([a, b], true);
    expect(keysOf(onSelected, 0)).toEqual(['s2', 's0', 's1']);
    pick?.onToggleAll([c], false);
    expect(keysOf(onSelected, 1)).toEqual([]);
  });
});
