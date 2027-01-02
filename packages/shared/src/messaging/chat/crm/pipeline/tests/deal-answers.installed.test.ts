import { describe, expect, it } from 'vitest';
import { crmPipelinesRoutes } from '../crm-pipelines.routes';
import {
  dealBoardSchema,
  dealCardsPageSchema,
  dealContactsSchema,
  dealsOfChatSchema,
} from '../deal-board.schemas';
import { dealWriteResultSchema } from '../deal-write.schemas';
import {
  pipelineSavedSchema,
  pipelineSourceBodySchema,
  pipelineSourceResultSchema,
  pipelinesViewSchema,
} from '../pipelines.schemas';

// Phones keep the schemas they were built with for months: a later deal answer may add a field
// or a word, and an installed app must drop or close it, never refuse the whole answer.

const NOW = '2026-12-30T08:00:00.000Z';
const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const later = { added_later: 'x' };
const owner = { id: ID, name: 'x' };
const ref = { id: ID, name: 'المسار' };
const card = {
  ...{ deal_id: ID, stage_id: ID, title: null, contact_id: ID, name: null, phone: null },
  ...{ owner, channel: 'whatsapp', last_at: NOW },
};
const newer = { ...card, ...later, owner: { ...owner, ...later }, channel: 'carrier_pigeon' };
const read = { ...card, channel: null };
const board = (cards: object[], extra = {}) => ({
  ...{ source: 'custom', owner: 'all', owners_shown: true, can_move: true, server_now: NOW },
  ...{ pipeline: { ...ref, ...extra }, pipelines: [{ ...ref, ...extra }] },
  owners: [{ ...owner, ...extra }],
  stages: [{ ...ref, count: 1, cards, ...extra }],
  ...extra,
});
const view = (source: string, extra = {}) => ({
  ...{ source, can_manage: true, ...extra },
  pipelines: [{ ...ref, usable: true, stages: [{ ...ref, open_deals: 1, ...extra }], ...extra }],
});

describe('an installed app reads a newer deal answer', () => {
  it('drops a new field on every level of the board and closes an unknown channel', () => {
    expect(dealBoardSchema.parse(board([newer], later))).toEqual(board([read]));
  });

  it('reads a stage page, the contact panel and the contact search the same way', () => {
    const page = { stage: ID, count: 1, next_cursor: null, server_now: NOW };
    expect(dealCardsPageSchema.parse({ ...page, ...later, items: [newer] })).toEqual({
      ...page,
      items: [read],
    });
    const deal = { deal_id: ID, pipeline: ref, stage: ref, title: null, owner };
    expect(dealsOfChatSchema.parse({ items: [{ ...deal, ...later }], server_now: NOW })).toEqual({
      items: [deal],
      server_now: NOW,
    });
    const contact = { id: ID, name: null, phone: null };
    expect(dealContactsSchema.parse({ items: [{ ...contact, ...later }], ...later })).toEqual({
      items: [contact],
    });
  });

  it('reads the pipelines list and reads an unknown source as lead statuses', () => {
    expect(pipelinesViewSchema.parse(view('custom', later))).toEqual(view('custom'));
    expect(pipelinesViewSchema.parse(view('spreadsheet'))).toEqual(view('lead_status'));
  });

  it('reads the result of a write and of the source change', () => {
    const result = { deal_id: ID, stage_id: ID, moved: true };
    expect(dealWriteResultSchema.parse({ ...result, ...later })).toEqual(result);
    expect(pipelineSavedSchema.parse({ id: ID, ...later })).toEqual({ id: ID });
    expect(pipelineSourceResultSchema.parse({ source: 'custom', ...later })).toEqual({
      source: 'custom',
    });
  });

  it('answers the source change with its own schema, the request stays strict', () => {
    expect(crmPipelinesRoutes.source.response).toBe(pipelineSourceResultSchema);
    expect(crmPipelinesRoutes.source.response).not.toBe(pipelineSourceBodySchema);
    expect(pipelineSourceBodySchema.safeParse({ source: 'custom', ...later }).success).toBe(false);
  });
});
