import { describe, expect, it } from 'vitest';
import { crmDealRoutes } from '../crm-deals.routes';
import {
  dealBoardSchema,
  dealCardSchema,
  dealCardsPageSchema,
  dealsOfChatSchema,
} from '../deal-board.schemas';
import {
  dealCreateBodySchema,
  dealMoveBodySchema,
  dealUpdateBodySchema,
} from '../deal-write.schemas';
import {
  pipelineNameSchema,
  pipelinesViewSchema,
  pipelineSourceBodySchema,
  pipelineUpdateBodySchema,
} from '../pipelines.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const NOW = '2026-12-30T08:00:00.000Z';

const deal = {
  deal_id: ID,
  stage_id: ID,
  title: 'صفقة',
  contact_id: ID,
  name: 'عميل',
  phone: null,
  owner: null,
  channel: 'whatsapp',
  last_at: NOW,
};

describe('the deal contracts (docs/77-crm-pipeline-plan Task 9)', () => {
  it('read a deal card and refuse money, won or lost', () => {
    expect(dealCardSchema.safeParse(deal).success).toBe(true);
    expect(dealCardSchema.safeParse({ ...deal, amount: 100 }).success).toBe(false);
    expect(dealCardSchema.safeParse({ ...deal, won: true }).success).toBe(false);
  });

  it('carry server_now on every list answer', () => {
    const board = {
      source: 'custom',
      pipeline: { id: ID, name: 'مسار' },
      pipelines: [{ id: ID, name: 'مسار' }],
      owner: 'all',
      owners_shown: true,
      owners: [],
      can_move: true,
      stages: [{ id: ID, name: 'أولى', count: 1, cards: [deal] }],
    };
    expect(dealBoardSchema.safeParse(board).success).toBe(false);
    expect(dealBoardSchema.safeParse({ ...board, server_now: NOW }).success).toBe(true);
    const page = { stage: ID, count: 1, items: [deal], next_cursor: null };
    expect(dealCardsPageSchema.safeParse(page).success).toBe(false);
    expect(dealCardsPageSchema.safeParse({ ...page, server_now: NOW }).success).toBe(true);
    expect(dealsOfChatSchema.safeParse({ items: [] }).success).toBe(false);
    expect(dealsOfChatSchema.safeParse({ items: [], server_now: NOW }).success).toBe(true);
  });

  it('trim names and titles to 1-60 characters', () => {
    expect(pipelineNameSchema.parse('  مسار  ')).toBe('مسار');
    expect(pipelineNameSchema.safeParse('   ').success).toBe(false);
    expect(pipelineNameSchema.safeParse('x'.repeat(61)).success).toBe(false);
    const body = { pipeline_id: ID, stage_id: ID, contact_id: ID, title: ' x '.repeat(30) };
    expect(dealCreateBodySchema.safeParse(body).success).toBe(false);
    expect(dealCreateBodySchema.parse({ ...body, title: ' صفقة ' }).title).toBe('صفقة');
  });

  it('take one change at a time on a pipeline, a stage or a deal', () => {
    expect(pipelineUpdateBodySchema.safeParse({ name: 'x' }).success).toBe(true);
    expect(pipelineUpdateBodySchema.safeParse({ shift: 'up' }).success).toBe(true);
    expect(pipelineUpdateBodySchema.safeParse({ archived: true }).success).toBe(true);
    expect(pipelineUpdateBodySchema.safeParse({}).success).toBe(false);
    expect(pipelineUpdateBodySchema.safeParse({ name: 'x', archived: true }).success).toBe(false);
    expect(dealUpdateBodySchema.safeParse({ archived: true }).success).toBe(true);
    expect(dealUpdateBodySchema.safeParse({ title: 'x', archived: true }).success).toBe(false);
    expect(dealMoveBodySchema.safeParse({ from: ID, to: ID, confirmed: true }).success).toBe(false);
  });

  it('choose a source of the two and read the pipelines with their stages', () => {
    expect(pipelineSourceBodySchema.safeParse({ source: 'custom' }).success).toBe(true);
    expect(pipelineSourceBodySchema.safeParse({ source: 'boards' }).success).toBe(false);
    const view = {
      source: 'lead_status',
      can_manage: true,
      pipelines: [
        { id: ID, name: 'مسار', usable: true, stages: [{ id: ID, name: 'أ', open_deals: 0 }] },
      ],
    };
    expect(pipelinesViewSchema.safeParse(view).success).toBe(true);
  });

  it('name every route under the pipeline tag', () => {
    for (const route of Object.values(crmDealRoutes)) expect(route.tags).toEqual(['pipeline']);
  });
});
