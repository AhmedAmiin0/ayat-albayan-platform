import { aPipelineCard } from '@ab/shared/testing';
import { describe, expect, it } from 'vitest';
import { aBoard } from '@/features/sales/pipeline/testing/pipeline-api';
import {
  searchWith,
  stageOf,
} from '@/features/sales/pipeline/PipelinePage/model/pipeline-page.helpers';

describe('the pipeline URL defaults', () => {
  it('no stage: the first with a card in LEAD_STATUSES order, else «جديد»', () => {
    const cards = [
      aPipelineCard().inStage('no_reply').build(),
      aPipelineCard().inStage('contacted').build(),
    ];
    expect(stageOf(undefined, aBoard(cards))).toBe('contacted');
    expect(stageOf(undefined, aBoard([]))).toBe('new');
    expect(stageOf('lost', aBoard(cards))).toBe('lost');
  });

  it('leaves each default out and drops the walked pages on any change', () => {
    expect(searchWith({ after: ['c'] }, { owner: 'mine' }, 'sales')).toEqual({
      after: undefined,
      owner: undefined,
      tab: undefined,
    });
    expect(searchWith({}, { owner: 'all' }, 'admin').owner).toBeUndefined();
    expect(searchWith({}, { owner: 'all' }, 'sales').owner).toBe('all');
    expect(searchWith({ tab: 'list' }, { tab: 'board' }, 'admin').tab).toBeUndefined();
  });
});
