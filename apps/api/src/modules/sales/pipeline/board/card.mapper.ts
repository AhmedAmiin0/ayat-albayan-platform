import { LEAD_STATUSES } from '@ab/catalog';
import { phoneE164 } from '@ab/core';
import { nextFollowUpAt, type PipelineCard, type PipelinePerson } from '@ab/shared';
import { shownBody } from '@/common/infra/crm-history/crm-history-link';
import { lockOf } from '@/modules/sales/pipeline/move';
import type { CardContext, PipelineCardRow } from './board.types';
import { factsOf } from './card-facts';
import { judge } from './judge';

const FOLLOW_UP_STAGES: readonly string[] = ['interested_no_slot', 'no_reply'];

/** A stored number the shared phone rules refuse goes out as none: each client parses the board. */
const phoneOf = (row: PipelineCardRow): string | null =>
  phoneE164.nullable().catch(null).parse(row.phone);

const ownerOf = (row: PipelineCardRow, ctx: CardContext): PipelinePerson | null =>
  row.owner_id === null ? null : (ctx.names.get(row.owner_id) ?? { id: row.owner_id, name: '' });

function followUpOf(row: PipelineCardRow, ctx: CardContext): PipelineCard['follow_up'] {
  if (!FOLLOW_UP_STAGES.includes(row.status)) return null;
  const due = ctx.timing === null ? null : nextFollowUpAt(row, ctx.timing.hours);
  return { at: due?.toISOString() ?? null, paused: row.follow_up_paused };
}

/** One board card from its row; its moves only for a viewer who may move (none otherwise). */
export function cardOf(row: PipelineCardRow, ctx: CardContext): PipelineCard {
  const { facts, trial } = factsOf(row, ctx);
  const moves = ctx.viewer.canMove
    ? LEAD_STATUSES.map((to) => judge({ from: row.status, to, facts, viewer: ctx.viewer }))
    : [];
  const locked = lockOf({
    base: ctx.viewer.base,
    enforced: ctx.enforced,
    assignedTo: row.assigned_to,
    viewer: ctx.viewer.id,
  });
  return {
    lead_id: row.lead_id,
    stage: row.status,
    name: row.name,
    phone: phoneOf(row),
    owner: ownerOf(row, ctx),
    channel: 'whatsapp',
    last_at: row.last_at,
    goal: row.goal,
    last_preview: shownBody({
      direction: row.last_direction,
      media_mime: row.last_media_mime,
      body: row.last_body,
    }),
    last_direction: row.last_direction,
    last_media_mime: row.last_media_mime,
    other_number: row.other_lead,
    family: facts.family,
    subscribed: row.subscribed,
    trial: row.status === 'converted' ? null : trial,
    follow_up: followUpOf(row, ctx),
    moves,
    locked,
  };
}
