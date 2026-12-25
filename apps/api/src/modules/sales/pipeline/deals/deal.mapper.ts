import { phoneE164 } from '@ab/core';
import {
  dealWriteResultSchema,
  type DealCard,
  type DealOfChat,
  type DealWriteResult,
  type PipelinePerson,
} from '@ab/shared';
import type { DealCardRow, DealOfChatRow, DealOutcomeRow } from './deal.types';

type Names = ReadonlyMap<string, PipelinePerson>;

/** The contact's chat owner, by name; an owner whose profile is gone keeps an empty name. */
const personOf = (id: string | null, names: Names): PipelinePerson | null =>
  id === null ? null : (names.get(id) ?? { id, name: '' });

/** A stored number the shared phone rules refuse goes out as none: each client parses it. */
export const shownPhone = (phone: string | null): string | null =>
  phoneE164.nullable().catch(null).parse(phone);

/** One deal card from its crm_deal_cards row. */
export function dealCardOf(row: DealCardRow, names: Names): DealCard {
  return {
    deal_id: row.deal_id,
    stage_id: row.stage_id,
    title: row.title,
    contact_id: row.contact_id,
    name: row.name,
    phone: shownPhone(row.phone),
    owner: personOf(row.owner_id, names),
    channel: row.channel,
    last_at: row.last_at,
  };
}

export function dealOfChatOf(row: DealOfChatRow, names: Names): DealOfChat {
  return {
    deal_id: row.deal_id,
    pipeline: { id: row.pipeline_id, name: row.pipeline_name },
    stage: { id: row.stage_id, name: row.stage_name },
    title: row.title,
    owner: personOf(row.owner_id, names),
  };
}

/** A done write's answer; a done write that names no deal or stage is a 500, never a guess. */
export function writeResultOf(row: DealOutcomeRow, moved: boolean): DealWriteResult {
  return dealWriteResultSchema.parse({ deal_id: row.deal_id, stage_id: row.stage_id, moved });
}

/** Profiles by id, for the owners of the rows. */
export function nameMap(people: readonly { id: string; full_name: string }[]): Names {
  return new Map(
    people.map((p): [string, PipelinePerson] => [p.id, { id: p.id, name: p.full_name }]),
  );
}

/** The owner ids of rows, without the empty ones. */
export const ownersOf = (found: readonly { owner_id: string | null }[]): string[] =>
  found.flatMap((r) => (r.owner_id === null ? [] : [r.owner_id]));
