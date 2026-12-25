import { describe, expect, it } from 'vitest';
import { cursorOf } from '@/modules/messaging/numbers/crm/automations/runs/runs-page';

const ID = 'b7000000-0000-4000-8000-000000000001';

describe('the run log cursor', () => {
  it('reads an instant and a uuid', () => {
    expect(cursorOf(`2027-01-04T08:00:00+00:00|${ID}`)).toEqual({
      at: '2027-01-04T08:00:00+00:00',
      id: ID,
    });
  });

  it('refuses anything else, so nothing crafted reaches the filter', () => {
    for (const bad of [
      undefined,
      'x',
      `Tue, 01 Jan 2027|${ID}`,
      '2027-01-04T08:00:00Z|id.gt.0),or(a.eq.1',
    ])
      expect(cursorOf(bad)).toBeNull();
  });
});
