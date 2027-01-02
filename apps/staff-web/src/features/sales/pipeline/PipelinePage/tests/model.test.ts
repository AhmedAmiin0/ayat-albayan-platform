import { aPipelineCard } from '@ab/shared/testing';
import { locale, t } from '@ab/web-kit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aBoard, movesOf, NOW } from '@/features/sales/pipeline/testing/pipeline-api';
import {
  failureText,
  focusAfterMove,
  withConfirm,
} from '@/features/sales/pipeline/PipelinePage/model/move-words';
import {
  cardsContext,
  onScreenOf,
} from '@/features/sales/pipeline/PipelinePage/model/pipeline-context';

const E = t.crm.pipeline.errors;
const ask = { clock: { cycle: '24', locale } as const, now: new Date(NOW) };

describe('a failed move in words', () => {
  it('says the reason the server gave, and only that it failed without one', () => {
    expect(failureText({ code: 'move_refused', reason: 'lost' }, ask)).toBe(
      t.crm.pipeline.reasons.lost,
    );
    expect(failureText({ code: 'move_refused' }, ask)).toBe(E.failed);
    expect(failureText({ code: 'stage_changed' }, ask)).toBe(E.failed);
    expect(failureText({ code: 'not_your_lead' }, ask)).toBe(E.not_your_lead);
    expect(failureText({ code: 'failed' }, ask)).toBe(E.failed);
  });

  it('the confirmation the server asks replaces the answer of that stage alone', () => {
    const card = aPipelineCard().withMoves(movesOf('new')).build();
    const at = '2026-12-31T10:00:00Z';
    const asked = { code: 'needs_confirm', reason: 'lost', at } as const;
    const { moves } = withConfirm(card, { to: 'lost', failure: asked });
    const changed = moves.filter((m) => m.kind === 'confirm');
    expect(changed).toEqual([{ stage: 'lost', kind: 'confirm', reason: 'lost', at, opens: null }]);
    const bare = withConfirm(card, { to: 'lost', failure: { code: 'needs_confirm' } });
    expect(bare.moves.find((m) => m.stage === 'lost')).toMatchObject({ reason: null, at: null });
  });
});

describe('focus after a move', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML =
      '<button id="second"></button><div role="dialog"><button id="in"></button></div>';
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });
  const after = (ids: string[]) => {
    focusAfterMove(ids);
    vi.runAllTimers();
    return document.activeElement?.id;
  };

  it('goes to the first of them that is on screen', () => {
    expect(after(['gone', 'second'])).toBe('second');
  });

  it('stays in a dialog opened meanwhile, and nowhere when none is on screen', () => {
    expect(after(['gone'])).toBe('');
    document.getElementById('in')?.focus();
    expect(after(['second'])).toBe('in');
  });
});

describe('what the cards are drawn with', () => {
  const rest = { base: 'admin' as const, pendingId: null, onMove: vi.fn() };
  const card = aPipelineCard().inStage('lost').build();
  const board = aBoard([card]);

  it('counts ages from the server; before the board nobody moves and no owner shows', () => {
    expect(cardsContext({ ...rest, board })).toMatchObject({
      ...{ now: new Date(NOW), ownersShown: true, canMove: true },
    });
    expect(cardsContext({ ...rest, board: undefined })).toMatchObject({
      ...{ ownersShown: false, canMove: false },
    });
  });

  it('on screen are the page of the list, or the column of the board', () => {
    const page = { stage: 'lost' as const, count: 1, items: [card], next_cursor: null };
    const list = { tab: 'list' as const, board, page: { ...page, server_now: NOW } };
    expect(onScreenOf(list)('lost')).toEqual([card]);
    expect(onScreenOf({ ...list, page: undefined })('lost')).toEqual([]);
    const columns = { tab: 'board' as const, page: undefined };
    expect(onScreenOf({ ...columns, board })('lost')).toEqual([card]);
    expect(onScreenOf({ ...columns, board: undefined })('lost')).toEqual([]);
  });
});
