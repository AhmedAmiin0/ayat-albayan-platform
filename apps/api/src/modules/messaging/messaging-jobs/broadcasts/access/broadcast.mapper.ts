import {
  broadcastAudienceSchema,
  broadcastDetailSchema,
  broadcastParamsSchema,
  broadcastRowSchema,
  broadcastStateSchema,
  holdReasonSchema,
  leftOutCountsSchema,
  waitReasonSchema,
  type BroadcastDetail,
  type BroadcastRow,
} from '@ab/shared';
import { asResponse } from '@/common/http/returns';
import type { BroadcastRecord } from '@/modules/messaging/messaging-jobs/broadcasts/store';

type Outcomes = Readonly<Record<string, number>>;

const stateOf = broadcastStateSchema.catch('done');
const waitOf = waitReasonSchema.nullable().catch(null);
const heldOf = holdReasonSchema.nullable().catch(null);
const paramsOf = broadcastParamsSchema.catch({});
const audienceOf = broadcastAudienceSchema.nullable().catch(null);

/** A list row; a stored word this API does not know reads closed, never a 500. */
export const toBroadcastRow = (r: BroadcastRecord, outcomes: Outcomes): BroadcastRow =>
  asResponse(broadcastRowSchema, {
    id: r.id,
    name: r.name,
    state: stateOf.parse(r.state),
    wait_reason: waitOf.parse(r.wait_reason),
    held_reason: heldOf.parse(r.held_reason),
    template_key: r.template_key,
    starts_at: r.starts_at,
    started_at: r.started_at,
    finished_at: r.finished_at,
    people_total: r.people_total,
    outcomes,
    version: r.version,
    created_at: r.created_at,
  });

export const toBroadcastDetail = (
  r: BroadcastRecord,
  input: { outcomes: Outcomes; now: Date },
): BroadcastDetail =>
  asResponse(broadcastDetailSchema, {
    ...toBroadcastRow(r, input.outcomes),
    sender_key: r.sender_key,
    params: paramsOf.parse(r.params),
    audience: audienceOf.parse(r.audience),
    per_minute: r.per_minute,
    day_cap: r.day_cap,
    left_out: leftOutCountsSchema.parse(r.left_out),
    tests_sent: r.tests_sent,
    last_test_at: r.last_test_at,
    copy_of: r.copy_of,
    server_now: input.now.toISOString(),
  });

/** The counts RPC's rows as one outcome map per campaign. */
export function outcomesById(
  found: readonly { broadcast_id: string; outcome: string; n: number }[],
): Map<string, Record<string, number>> {
  const out = new Map<string, Record<string, number>>();
  for (const r of found) out.set(r.broadcast_id, { ...out.get(r.broadcast_id), [r.outcome]: r.n });
  return out;
}
