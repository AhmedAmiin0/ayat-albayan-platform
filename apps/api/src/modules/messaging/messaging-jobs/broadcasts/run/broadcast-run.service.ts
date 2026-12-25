import {
  broadcastMovedSchema,
  type BroadcastMove,
  type BroadcastStart,
  type BroadcastState,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, httpError } from '@/common/http/errors';
import { BroadcastAccess } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import { CrmBroadcastsJob } from '@/modules/messaging/messaging-jobs/broadcasts/job';
import { BroadcastRunRepo } from '@/modules/messaging/messaging-jobs/broadcasts/store';
import { BroadcastReady } from './broadcast-ready';
import { countChanged, moveResult } from './move-answer';

/** The moves a person may make; held and done are the job's (rule 10). */
const PERSON_MOVES: ReadonlySet<string> = new Set([
  'running>paused',
  'paused>running',
  'held>running',
  'scheduled>draft',
  ...['draft', 'scheduled', 'running', 'paused', 'held'].map((s) => `${s}>cancelled`),
]);

const testAnswerSchema = z.object({ ok: z.boolean(), code: z.string().optional() });
const TEST_STATUS = z.record(z.string(), z.int()).readonly().decode({ test_too_soon: 429 });

interface One {
  id: string;
  user: AuthUser;
}

/** Start, move and test a campaign; every state change is crm_broadcast_move. */
@Injectable()
export class BroadcastRunService {
  constructor(
    private readonly access: BroadcastAccess,
    private readonly ready: BroadcastReady,
    private readonly run: BroadcastRunRepo,
    private readonly job: CrmBroadcastsJob,
  ) {}

  /** 409 estimate_changed (new counts), empty_audience, template_not_ready, sender_busy. */
  async start({ id, user }: One, body: BroadcastStart) {
    const actor = this.access.viewer(user);
    await this.ready.assertTemplate(await this.ready.found(id));
    const to: BroadcastState = body.starts_at ? 'scheduled' : 'running';
    const seen = { ...body.seen, ...(body.starts_at ? { starts_at: body.starts_at } : {}) };
    const answer = await this.run.move({
      id,
      actor,
      from: 'draft',
      to,
      version: body.version,
      seen,
    });
    if (countChanged(answer.error)) throw await this.ready.changed(actor, id);
    const moved = moveResult(answer);
    if (to === 'running') await this.job.kick();
    return broadcastMovedSchema.parse(moved);
  }

  /** 400 move_not_allowed for a move only the job makes; 409 state_changed when stale. */
  async move({ id, user }: One, body: BroadcastMove) {
    const actor = this.access.viewer(user);
    if (!PERSON_MOVES.has(`${body.from}>${body.to}`)) throw badRequest('move_not_allowed');
    const moved = moveResult(await this.run.move({ id, actor, ...body, seen: {} }));
    if (body.to === 'running') await this.job.kick();
    return broadcastMovedSchema.parse(moved);
  }

  /** One copy to the viewer's phone; 429 test_too_soon, 409 no_phone or template_not_ready. */
  async test({ id, user }: One) {
    const viewer = this.access.viewer(user);
    const campaign = await this.ready.found(id);
    const answer = testAnswerSchema.parse(await this.run.test(id, viewer));
    if (!answer.ok) {
      const code = answer.code ?? 'template_not_ready';
      throw httpError(TEST_STATUS[code] ?? 409, code);
    }
    return broadcastMovedSchema.parse(campaign);
  }
}
