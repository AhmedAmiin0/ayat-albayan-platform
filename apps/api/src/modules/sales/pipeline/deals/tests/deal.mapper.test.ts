import { describe, expect, it } from 'vitest';
import { dealCardOf, nameMap, ownersOf, writeResultOf } from '@/modules/sales/pipeline/deals';

const OWNER = 'b1000000-0000-4000-8000-000000000002';
const DEAL = 'd3000000-0000-4000-8000-000000000001';
const STAGE = 'd2000000-0000-4000-8000-000000000001';
const ROW = {
  ...{ deal_id: DEAL, stage_id: STAGE, title: 'باقة', contact_id: null, name: null },
  ...{ phone: null, owner_id: OWNER, channel: null, last_at: '2026-12-30T07:00:00.000Z' },
  ...{ created_at: '2026-12-29T07:00:00.000Z', stage_count: 1 },
};

describe('the deal mapper', () => {
  it('names the owner from the profiles, and keeps a gone profile with an empty name', () => {
    const names = nameMap([{ id: OWNER, full_name: 'سلمى' }]);
    expect(dealCardOf(ROW, names).owner).toEqual({ id: OWNER, name: 'سلمى' });
    expect(dealCardOf(ROW, nameMap([])).owner).toEqual({ id: OWNER, name: '' });
    expect(dealCardOf({ ...ROW, owner_id: null }, names).owner).toBeNull();
  });

  it('carries a deal with no contact as it is (the admin only, decided in SQL)', () => {
    expect(dealCardOf(ROW, nameMap([]))).toMatchObject({ contact_id: null, channel: null });
  });

  it('lists the owners of rows without the empty ones', () => {
    expect(ownersOf([{ owner_id: OWNER }, { owner_id: null }])).toEqual([OWNER]);
  });

  it('answers a done write, and refuses one that names no deal', () => {
    const done = { outcome: 'moved', deal_id: DEAL, stage_id: STAGE };
    expect(writeResultOf(done, true)).toEqual({ deal_id: DEAL, stage_id: STAGE, moved: true });
    expect(() => writeResultOf({ ...done, deal_id: null }, true)).toThrow();
  });

  it('sends a stored number the phone rules refuse as no number, and keeps a valid one', () => {
    expect(dealCardOf({ ...ROW, phone: '+9665000069001' }, nameMap([])).phone).toBeNull();
    expect(dealCardOf({ ...ROW, phone: '+966500006501' }, nameMap([])).phone).toBe('+966500006501');
  });
});
