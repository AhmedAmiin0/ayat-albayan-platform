import { describe, expect, it } from 'vitest';
import { paperStanding } from '../paper-state';
import type { HeldPaper } from '../paper-state.types';

const clock = { now: new Date('2026-12-22T09:00:00Z'), tz: 'Asia/Riyadh' };
const paper = (patch: Partial<HeldPaper> = {}): HeldPaper => ({
  kind_id: 'identity',
  contract_id: null,
  valid_until: null,
  accepted_at: '2026-01-04T08:00:00.000Z',
  ...patch,
});
const contracts = [
  { id: 'old', until_day: '2026-01-03' },
  { id: 'now', until_day: '2027-01-03' },
  { id: 'open', until_day: null },
];
const standing = (patch: Partial<HeldPaper>) =>
  paperStanding({ paper: paper(patch), contracts, remindDays: [60, 30] }, clock);

describe('paperStanding: how one paper stands (docs/81 §6)', () => {
  it('runs, ends and ended by its own last day', () => {
    expect(standing({})).toEqual({ valid_until: null, state: 'valid', days_left: null });
    expect(standing({ valid_until: '2027-01-11' })).toEqual({
      valid_until: '2027-01-11',
      state: 'ending',
      days_left: 20,
    });
    expect(standing({ valid_until: '2026-12-21' })).toMatchObject({ state: 'ended' });
  });

  it('waits until the office accepts it, whatever day the person wrote', () => {
    const sent = standing({ accepted_at: null, valid_until: '2026-12-21' });
    expect(sent).toEqual({ valid_until: '2026-12-21', state: 'waiting', days_left: null });
  });

  it("a contract paper has its contract's last day", () => {
    expect(standing({ contract_id: 'now' })).toEqual({
      valid_until: '2027-01-03',
      state: 'ending',
      days_left: 12,
    });
    expect(standing({ contract_id: 'old' })).toMatchObject({ state: 'ended', days_left: -353 });
    expect(standing({ contract_id: 'open' })).toMatchObject({ state: 'valid', days_left: null });
    expect(standing({ contract_id: 'gone' })).toMatchObject({ state: 'valid', days_left: null });
  });
});
