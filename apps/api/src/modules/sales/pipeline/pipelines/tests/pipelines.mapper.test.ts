import { describe, expect, it } from 'vitest';
import { pipelinesOf } from '@/modules/sales/pipeline/pipelines';

const P1 = 'd1000000-0000-4000-8000-000000000001';
const P2 = 'd1000000-0000-4000-8000-000000000002';
const S1 = 'd2000000-0000-4000-8000-000000000001';
const S2 = 'd2000000-0000-4000-8000-000000000002';

const row = (pipeline: string, stage: string | null, open: number | null = null) => ({
  ...{ pipeline_id: pipeline, pipeline_name: `p-${pipeline.slice(-1)}`, pipeline_position: 0 },
  ...{ stage_id: stage, stage_name: stage === null ? null : `s-${stage.slice(-1)}` },
  ...{ stage_position: 0, open_deals: open },
});

describe('pipelinesOf', () => {
  it('groups the stage rows under their pipeline, in the order read', () => {
    expect(pipelinesOf([row(P1, S1, 2), row(P1, S2, 0), row(P2, null)])).toEqual([
      {
        id: P1,
        name: 'p-1',
        usable: true,
        stages: [
          { id: S1, name: 's-1', open_deals: 2 },
          { id: S2, name: 's-2', open_deals: 0 },
        ],
      },
      { id: P2, name: 'p-2', usable: false, stages: [] },
    ]);
  });

  it('keeps open_deals null for a viewer without pipeline.manage', () => {
    expect(pipelinesOf([row(P1, S1)])[0]?.stages[0]?.open_deals).toBeNull();
  });

  it('answers no pipeline for no row', () => {
    expect(pipelinesOf([])).toEqual([]);
  });
});
