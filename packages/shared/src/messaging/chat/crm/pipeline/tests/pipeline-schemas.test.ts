import { describe, expect, it } from 'vitest';
import { crmPipelineRoutes } from '../crm-pipeline.routes';
import { pipelineBoardSchema, pipelineCardsPageSchema } from '../pipeline-board.schemas';
import { pipelineCardSchema, pipelineMoveSchema } from '../pipeline-card.schemas';
import { pipelineMoveBodySchema, pipelineMoveRefusalSchema } from '../pipeline-move.schemas';
import { pipelineOpeningSchema } from '../pipeline-moves.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const NOW = '2026-12-30T08:00:00.000Z';

const card = {
  lead_id: ID,
  stage: 'new',
  name: 'عميل',
  phone: null,
  owner: null,
  channel: 'whatsapp',
  last_at: NOW,
  goal: null,
  last_preview: null,
  last_direction: null,
  last_media_mime: null,
  other_number: false,
  family: 'none',
  subscribed: false,
  trial: null,
  follow_up: null,
  moves: [{ stage: 'contacted', kind: 'free', reason: null, at: null, opens: null }],
  locked: null,
};

describe('the pipeline contracts (docs/77-crm-pipeline-plan Task 3)', () => {
  it('read a card and never pass on an extra key such as money or a child', () => {
    expect(pipelineCardSchema.parse({ ...card, price: 100, child_name: 'x' })).toEqual(card);
    expect(pipelineMoveSchema.parse({ ...card.moves[0], label: 'x' })).toEqual(card.moves[0]);
  });

  it('carry server_now on every list answer', () => {
    const board = {
      source: 'lead_status',
      owner: 'all',
      owners_shown: true,
      owners: [],
      can_move: true,
      stages: [{ stage: 'new', count: 1, cards: [card] }],
    };
    expect(pipelineBoardSchema.safeParse(board).success).toBe(false);
    expect(pipelineBoardSchema.safeParse({ ...board, server_now: NOW }).success).toBe(true);
    const page = { stage: 'new', count: 1, items: [card], next_cursor: null };
    expect(pipelineCardsPageSchema.safeParse(page).success).toBe(false);
    expect(pipelineCardsPageSchema.safeParse({ ...page, server_now: NOW }).success).toBe(true);
  });

  it('take a move with confirmed false by default and refuse anything else', () => {
    expect(pipelineMoveBodySchema.parse({ from: 'new', to: 'lost' })).toEqual({
      from: 'new',
      to: 'lost',
      confirmed: false,
    });
    expect(pipelineMoveBodySchema.safeParse({ from: 'new', to: 'won' }).success).toBe(false);
    expect(pipelineMoveBodySchema.safeParse({ from: 'new', to: 'lost', x: 1 }).success).toBe(false);
  });

  it('read a refused move with its stage, reason and time, and refuse an unknown code', () => {
    const body = { code: 'move_refused', message: 'move_refused', reason: 'trial_ahead', at: NOW };
    expect(pipelineMoveRefusalSchema.parse(body)).toMatchObject({ reason: 'trial_ahead' });
    expect(pipelineMoveRefusalSchema.parse({ code: 'stage_changed', stage: 'lost' }).stage).toBe(
      'lost',
    );
    expect(pipelineMoveRefusalSchema.safeParse({ code: 'teapot' }).success).toBe(false);
  });

  it('name the two reasons an action opens something, and only those', () => {
    expect(pipelineOpeningSchema.options).toEqual(['book_trial', 'subscribe']);
    expect(pipelineOpeningSchema.safeParse('lost').success).toBe(false);
  });

  it('guard every route with a pipeline key', () => {
    expect(crmPipelineRoutes.board.permissions).toEqual(['pipeline.read']);
    expect(crmPipelineRoutes.cards.permissions).toEqual(['pipeline.read']);
    expect(crmPipelineRoutes.move.permissions).toEqual(['pipeline.move']);
  });
});
