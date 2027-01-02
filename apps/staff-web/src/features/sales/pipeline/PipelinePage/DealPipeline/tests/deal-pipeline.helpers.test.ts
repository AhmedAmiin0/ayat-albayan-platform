import { aDealBoard, aDealCard } from '@ab/shared/testing';
import { t } from '@ab/web-kit';
import { describe, expect, it, vi } from 'vitest';
import type { DealFailure } from '@/features/sales/pipeline/api';
import { DEAL_OUTCOME } from '@/features/sales/pipeline/PipelinePage/DealPipeline/deal-outcome';
import * as h from '@/features/sales/pipeline/PipelinePage/DealPipeline/deal-pipeline.helpers';

const P = t.crm.pipeline;
const card = aDealCard().build();
const board = aDealBoard().withCards([card]).build();
const [first = { id: '', name: '' }, second = { id: '', name: '' }] = board.stages;

describe('before the board is read', () => {
  it('there is no column, tab, row, pipeline or deal, and nobody moves', () => {
    for (const list of [h.dealColumns, h.dealTabs, h.pickerOptions])
      expect(list(undefined)).toEqual([]);
    expect(h.dealRows(undefined, card)).toEqual([]);
    expect(h.dealStageOf('x', undefined)).toBe('');
    expect(h.stageName(undefined, 'x')).toBe('');
    const ctx = h.dealContext(undefined, { pendingId: null, open: vi.fn() });
    expect(ctx).toMatchObject({ ownersShown: false, canMove: false });
    const onScreen = { page: undefined, board: undefined };
    expect(h.dealsOnScreen({ ...onScreen, tab: 'list' })(first.id)).toEqual([]);
    expect(h.dealsOnScreen({ ...onScreen, tab: 'board' })(first.id)).toEqual([]);
  });
});

describe('the board in words', () => {
  it('opens the asked stage, else the first with a deal, else the first', () => {
    expect(h.dealStageOf(second.id, board)).toBe(second.id);
    const inSecond = aDealBoard()
      .withCards([aDealCard().inStage(second.id).build()])
      .build();
    expect(h.dealStageOf('unknown', inSecond)).toBe(second.id);
    expect(h.dealStageOf(undefined, aDealBoard().build())).toBe(first.id);
  });

  it('the current stage is plain text in the move dialog, the others can be picked', () => {
    expect(h.dealRows(board, card).map((r) => r.text)).toEqual([P.move.current, null]);
    expect(h.dealColumns(board).map((c) => c.count)).toEqual([1, 0]);
    expect(h.dealTabs(board).map((s) => s.label)).toEqual([first.name, second.name]);
  });

  it('nothing under «mine» is the filter, not an empty academy', () => {
    const mine = aDealBoard({ ...aDealBoard().build(), owner: 'mine' });
    expect(h.dealsEmptyMine(mine.build())).toBe(true);
    expect(h.dealsEmptyMine(mine.withCards([card]).build())).toBe(false);
    expect(h.dealsEmptyMine(board)).toBe(false);
  });

  it('a toast offers the stage a deal moved to, when it moved', () => {
    const view = vi.fn();
    expect(h.toastViewOf(null, view)).toBeUndefined();
    h.toastViewOf('s', view)?.onClick();
    expect(view).toHaveBeenCalledWith('s');
  });
});

describe('a deal move that failed', () => {
  const codes = [
    ...['gone', 'stage_missing', 'source_changed', 'failed', 'pipeline_missing', 'name_taken'],
    ...['stage_not_empty', 'pipeline_not_empty', 'pipeline_in_use', 'contacts_required'],
  ] as DealFailure['code'][];

  it.each(codes)('%s has its own words', (code) => {
    expect(h.dealFailureText({ code }, board)).not.toBe('');
  });

  it('names the stage the deal went to', () => {
    const text = h.dealFailureText({ code: 'stage_changed', stage: second.id }, board);
    expect(text).toContain(second.name);
    expect(h.dealFailureText({ code: 'stage_changed' }, undefined)).not.toContain('{stage}');
  });

  it('the board itself says when contacts are missing, else that it failed', () => {
    expect(h.boardErrorText({ code: 'contacts_required' })).toBe(P.errors.contacts_required);
    expect(h.boardErrorText(null)).toBe(P.states.failed);
  });

  it('closes the dialog of a deal that moved or went, and keeps it for the rest', () => {
    const step = (code: DealFailure['code']) =>
      DEAL_OUTCOME.stepOf({ text: '', failure: { code }, card });
    expect([step('gone'), step('stage_changed')]).toEqual(['close', 'close']);
    expect(step('failed')).toBe('stay');
    expect(DEAL_OUTCOME.idOf(card)).toBe(card.deal_id);
    expect(DEAL_OUTCOME.asked({ text: '', failure: { code: 'failed' }, card })).toEqual({ card });
  });
});
