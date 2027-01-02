import { LEAD_STATUSES, type LeadStatus } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { boardMove } from '@/modules/sales/pipeline/move/board-move';
import { aMoveFacts } from '@/modules/sales/pipeline/move/move-facts.builder';

// docs/77-crm-pipeline-plan «Moving a card», Review focus 2: every pair with the plain facts (no
// family, no package, no trial, no follow-up due), written out by hand. Rows are `from`, columns
// `to`, both in LEAD_STATUSES order.

const C = 'current';
const F = 'free';
const NIA = 'refused:new_is_automatic';
const NFH = 'refused:not_from_here';
const CF = 'refused:contact_first';
const FIX = 'refused:converted_fixed';
const BOOK = 'action:book_trial';
const SUB = 'action:subscribe';
const LOST = 'confirm:lost';
const NONE = 'confirm:no_trial_found';

//          new   contacted ins  booked done  converted no_reply lost
const TABLE: Record<LeadStatus, readonly string[]> = {
  new: [C, F, F, BOOK, NFH, SUB, F, LOST],
  contacted: [NIA, C, F, BOOK, NFH, SUB, F, LOST],
  interested_no_slot: [NIA, NFH, C, BOOK, NFH, SUB, F, LOST],
  trial_booked: [NIA, NFH, NFH, C, NONE, SUB, F, LOST],
  trial_done: [NIA, NFH, F, NFH, C, SUB, NFH, LOST],
  converted: [FIX, FIX, FIX, FIX, FIX, C, FIX, FIX],
  no_reply: [NIA, F, F, BOOK, NFH, SUB, C, LOST],
  lost: [NIA, F, CF, CF, CF, CF, CF, C],
};

const ORDER: readonly LeadStatus[] = [
  'new',
  'contacted',
  'interested_no_slot',
  'trial_booked',
  'trial_done',
  'converted',
  'no_reply',
  'lost',
];

const said = (from: LeadStatus, to: LeadStatus): string => {
  const a = boardMove(from, to, aMoveFacts().build());
  return a.reason ? `${a.kind}:${a.reason}` : a.kind;
};

describe('boardMove, the 8 × 8 table with the plain facts', () => {
  it('covers every status', () => {
    expect([...ORDER].sort()).toEqual([...LEAD_STATUSES].sort());
  });

  it.each(ORDER)('from %s', (from) => {
    expect(ORDER.map((to) => said(from, to))).toEqual(TABLE[from]);
  });

  it('refuses exactly ten pairs the table lacks', () => {
    const pairs = ORDER.flatMap((from) => ORDER.filter((to) => said(from, to) === NFH));
    expect(pairs).toHaveLength(10);
  });

  it('never answers free or a write for converted', () => {
    for (const from of ORDER)
      expect(['action', 'refused', 'current']).toContain(
        boardMove(from, 'converted', aMoveFacts().build()).kind,
      );
  });
});
