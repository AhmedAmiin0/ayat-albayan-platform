import { describe, expect, it } from 'vitest';
import { keys } from '../../../../keys.ts';
import { LAYAN, booking } from '../../bookings.fixture.ts';
import { type RuleResult, isBookingRule } from '../bookings.ts';

const { ref } = booking({});
const rule: RuleResult = {
  ref,
  key: keys.scheduleRule({ teacher: 't1', students: [LAYAN.key] }),
  students: [LAYAN],
  record: { columns: {}, refs: {} },
  issues: [],
};
const rejected: RuleResult = { ref, issues: [] };

describe('isBookingRule', () => {
  it('keeps a keyed rule and drops a row that only carries issues', () => {
    expect([rule, rejected].filter(isBookingRule)).toEqual([rule]);
  });
});
