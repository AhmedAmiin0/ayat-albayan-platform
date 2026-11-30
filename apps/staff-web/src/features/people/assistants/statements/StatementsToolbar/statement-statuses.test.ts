import { PAYOUT_STATUSES } from '@ab/catalog';
import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { STATUSES } from './statement-statuses';

describe('STATUSES', () => {
  it('lists every payout status in catalogue order with its label', () => {
    expect(STATUSES.map((s) => s.value)).toEqual([...PAYOUT_STATUSES]);
    expect(STATUSES.every((s) => s.label === t.enums.payoutStatus[s.value])).toBe(true);
  });
});
