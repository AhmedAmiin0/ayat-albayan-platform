import { describe, expect, it } from 'vitest';
import { pipelineBoardSchema, pipelineCardsPageSchema } from '../pipeline-board.schemas';
import { pipelineMoveResultSchema } from '../pipeline-move.schemas';

// Phones keep the schemas they were built with for months: a later answer may add a field or a
// word, and an installed app must drop or soften it, never refuse the whole page.

const NOW = '2026-12-30T08:00:00.000Z';
const LEAD = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const later = { added_later: 'x' };
const move = { stage: 'lost', kind: 'refused', reason: null, at: null, opens: null };
const card = {
  ...{ lead_id: LEAD, stage: 'new', name: null, phone: null, channel: 'whatsapp', last_at: NOW },
  ...{ goal: null, last_preview: null, last_direction: null, last_media_mime: null },
  ...{ other_number: false, family: 'none', subscribed: false, locked: null },
  owner: { id: LEAD, name: 'x' },
  trial: { state: 'none', starts_at: null, ends_at: null },
  follow_up: { at: null, paused: false },
  moves: [move],
};
const newer = {
  ...{ ...card, ...later, family: 'school', locked: 'on_leave' },
  owner: { ...card.owner, ...later },
  trial: { ...card.trial, ...later, state: 'moved' },
  follow_up: { ...card.follow_up, ...later },
  moves: [{ ...move, ...later, kind: 'ask_admin', reason: 'on_leave', opens: 'deal' }],
};
const board = (cards: object[], extra = {}) => ({
  ...{ source: 'lead_status', owner: 'all', owners_shown: true, can_move: true, server_now: NOW },
  owners: [{ ...card.owner, ...extra }],
  stages: [{ stage: 'new', count: 1, cards, ...extra }],
  ...extra,
});
const page = (items: object[], extra = {}) => ({
  ...{ stage: 'new', count: 1, items, next_cursor: null, server_now: NOW, ...extra },
});
/** An unknown lock locks; an unknown answer is a closed stage. */
const read = { ...card, locked: 'other_owner' };

describe('an installed app reads a newer pipeline answer', () => {
  it('drops a new field on every level of the board and softens an unknown word', () => {
    expect(pipelineBoardSchema.parse(board([newer], later))).toEqual(board([read]));
  });

  it('reads the pages of a stage the same way', () => {
    expect(pipelineCardsPageSchema.parse(page([newer], later))).toEqual(page([read]));
  });

  it('reads the result of a move', () => {
    const result = { stage: 'lost', moved: true };
    expect(pipelineMoveResultSchema.parse({ ...result, ...later })).toEqual(result);
  });
});
