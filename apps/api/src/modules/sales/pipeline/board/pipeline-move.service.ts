import { Injectable } from '@nestjs/common';
import { pipelineMoveKindSchema, type PipelineMoveBody, type PipelineMoveResult } from '@ab/shared';
import { z } from 'zod';
import type { AuthUser } from '@/common/auth/verify-token';
import { conflict, forbidden, notFound } from '@/common/http/errors';
import { PipelineSource } from '@/modules/sales/pipeline/common';
import { lockOf } from '@/modules/sales/pipeline/move';
import type { PipelineCardRow, PipelineViewer } from './board.types';
import { factsOf } from './card-facts';
import { CardContextLoader } from './card-context';
import { judge } from './judge';
import { PipelineRepo } from './pipeline.repo';
import { pipelineViewer } from './pipeline-viewer';

/** The 409 code each answer kind gets; null writes (current never reaches the write). */
const REFUSAL = z
  .record(pipelineMoveKindSchema, z.enum(['move_refused', 'needs_confirm']).nullable())
  .readonly()
  .decode({
    current: null,
    free: null,
    confirm: 'needs_confirm',
    action: 'move_refused',
    refused: 'move_refused',
  });

const unchanged = (row: PipelineCardRow): PipelineMoveResult => ({
  stage: row.status,
  moved: false,
});

/**
 * POST /crm/pipeline/leads/:id/move (docs/77-crm-pipeline-plan «Races»). boardMove runs again on
 * fresh facts; an action or a refused move is 409 move_refused whatever the client sends, a
 * confirm without `confirmed` is 409 needs_confirm. Never writes converted, nor trial_booked
 * without a real trial ahead (that move is only free when one is).
 */
@Injectable()
export class PipelineMoveService {
  constructor(
    private readonly repo: PipelineRepo,
    private readonly context: CardContextLoader,
    private readonly source: PipelineSource,
  ) {}

  async move(id: string, body: PipelineMoveBody, user: AuthUser): Promise<PipelineMoveResult> {
    const viewer = pipelineViewer(user);
    await this.source.assertIs('lead_status');
    const row = await this.read(viewer, id);
    if (row.status === body.to) return unchanged(row);
    if (row.status !== body.from) throw conflict('stage_changed', { stage: row.status });
    await this.assertMay(viewer, row, body);
    const moved = await this.repo.move({
      lead: id,
      from: body.from,
      to: body.to,
      actor: viewer.id,
    });
    return moved === null ? this.lost(viewer, { id, to: body.to }) : { stage: moved, moved: true };
  }

  /** 403 not_your_lead, 409 move_refused or needs_confirm, judged on fresh facts. */
  private async assertMay(
    viewer: PipelineViewer,
    row: PipelineCardRow,
    body: PipelineMoveBody,
  ): Promise<void> {
    const ctx = await this.context.load(viewer, [row]);
    const lock = lockOf({
      ...{ base: viewer.base, enforced: ctx.enforced },
      ...{ assignedTo: row.assigned_to, viewer: viewer.id },
    });
    if (lock !== null) throw forbidden('not_your_lead', { lock });
    const answer = judge({ from: row.status, to: body.to, facts: factsOf(row, ctx).facts, viewer });
    const code = REFUSAL[answer.kind];
    const asked = code === 'needs_confirm' && body.confirmed;
    if (code !== null && !asked) throw conflict(code, { reason: answer.reason, at: answer.at });
  }

  /** The row moved between the read and the write: already where asked is 200, else say where. */
  private async lost(
    viewer: PipelineViewer,
    asked: { id: string; to: PipelineMoveBody['to'] },
  ): Promise<PipelineMoveResult> {
    const now = await this.read(viewer, asked.id);
    if (now.status === asked.to) return unchanged(now);
    throw conflict('stage_changed', { stage: now.status });
  }

  /** The lead through the same visibility rule as the board; gone (or hidden) is 404. */
  private async read(viewer: PipelineViewer, id: string): Promise<PipelineCardRow> {
    const [row] = await this.repo.cards({
      ...{ viewer: viewer.id, mode: 'all', owner: null, stage: null },
      ...{ after: null, limit: 1, lead: id },
    });
    if (row === undefined) throw notFound('lead_not_found');
    return row;
  }
}
