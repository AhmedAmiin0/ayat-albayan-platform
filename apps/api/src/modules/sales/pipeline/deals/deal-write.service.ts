import { Injectable } from '@nestjs/common';
import {
  dealUpdateBodySchema,
  type DealCreateBody,
  type DealMoveBody,
  type DealUpdateBody,
  type DealWriteResult,
} from '@ab/shared';
import { z } from 'zod';
import type { AuthUser } from '@/common/auth/verify-token';
import { doneOrThrow } from '@/modules/sales/pipeline/common';
import { DealAccess } from './deal-access';
import { writeResultOf } from './deal.mapper';
import { DealRepo } from './deal.repo';
import type { DealOutcomeRow } from './deal.types';

const MISSING = 'deal_not_found';
const [byTitle, byArchive] = dealUpdateBodySchema.options;
/** The one change of a PATCH as crm_deal_update's two arguments. */
const changeSchema = z.union([
  byTitle.transform(({ title }) => ({ title, archive: false })),
  byArchive.transform(() => ({ title: null, archive: true })),
]);

const settle = (row: DealOutcomeRow): string =>
  doneOrThrow({ outcome: row.outcome, missing: MISSING, stage: row.stage_id });

/**
 * The deal writes (docs/77-crm-pipeline-plan «Custom pipelines and deals»): each SQL outcome is
 * one answer. A move is free within its pipeline by compare-and-set; already there is 200
 * moved:false. None touches a lead, a booking or a message.
 */
@Injectable()
export class DealWriteService {
  constructor(
    private readonly deals: DealRepo,
    private readonly access: DealAccess,
  ) {}

  async create(body: DealCreateBody, user: AuthUser): Promise<DealWriteResult> {
    const viewer = await this.access.viewer(user);
    const row = await this.deals.create({
      ...{ viewer: viewer.id, pipeline: body.pipeline_id, stage: body.stage_id },
      ...{ contact: body.contact_id, title: body.title },
    });
    settle(row);
    return writeResultOf(row, true);
  }

  async update(id: string, body: DealUpdateBody, user: AuthUser): Promise<DealWriteResult> {
    const viewer = await this.access.viewer(user);
    const change = changeSchema.parse(body);
    const row = await this.deals.update({ viewer: viewer.id, deal: id, ...change });
    settle(row);
    return writeResultOf(row, false);
  }

  async move(id: string, body: DealMoveBody, user: AuthUser): Promise<DealWriteResult> {
    const viewer = await this.access.viewer(user);
    const row = await this.deals.move({
      viewer: viewer.id,
      deal: id,
      from: body.from,
      to: body.to,
    });
    return writeResultOf(row, settle(row) === 'moved');
  }
}
