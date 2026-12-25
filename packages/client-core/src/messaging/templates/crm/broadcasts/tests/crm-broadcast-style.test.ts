import { BROADCAST_OUTCOMES, BROADCAST_STATES } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { BROADCAST_STATE_STYLE, broadcastOutcomeParts } from '..';

describe('the campaign looks, the same on web and phone', () => {
  it('every state has a chip; only held asks for a look', () => {
    for (const state of BROADCAST_STATES) expect(BROADCAST_STATE_STYLE[state]).toBeTruthy();
    const act = BROADCAST_STATES.filter((s) => BROADCAST_STATE_STYLE[s].tone === 'act');
    expect(act).toEqual(['held']);
  });

  it('every outcome in its fixed order; only failed and uncertain are flagged', () => {
    const parts = broadcastOutcomeParts({ sent: 3, failed: 1 }, (k) => k);
    expect(parts.map((p) => p.key)).toEqual([...BROADCAST_OUTCOMES]);
    expect(parts.find((p) => p.key === 'sent')?.value).toBe(3);
    expect(parts.filter((p) => 'flag' in p).map((p) => p.key)).toEqual(['failed', 'uncertain']);
  });
});
