import {
  broadcastParamsSchema,
  type BroadcastDetail,
  type BroadcastDraftPatch,
  type BroadcastPreview,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '@/common/auth/verify-token';
import { conflict, notFound } from '@/common/http/errors';
import {
  BroadcastAccess,
  outcomesById,
  toBroadcastDetail,
} from '@/modules/messaging/messaging-jobs/broadcasts/access';
import {
  CrmBroadcastReadsRepo,
  CrmBroadcastsRepo,
  type BroadcastRecord,
} from '@/modules/messaging/messaging-jobs/broadcasts/store';
import { previewBody } from './preview-body';
import { assertViewUsable } from './view-usable';

const previewSchema = z.object({
  total: z.int(),
  left_out: z.record(z.string(), z.int()),
  counts_only: z.boolean(),
  sample_name: z.string().nullable(),
});

interface One {
  id: string;
  user: AuthUser;
}

/** A campaign's detail, its draft edits and its review counts. */
@Injectable()
export class BroadcastDraftService {
  constructor(
    private readonly access: BroadcastAccess,
    private readonly repo: CrmBroadcastsRepo,
    private readonly reads: CrmBroadcastReadsRepo,
  ) {}

  async read({ id, user }: One): Promise<BroadcastDetail> {
    const viewer = this.access.viewer(user);
    return this.detail(viewer, await this.found(id));
  }

  /** Draft only: 409 not_draft once started, 409 stale for an old version. */
  async patch({ id, user }: One, body: BroadcastDraftPatch): Promise<BroadcastDetail> {
    const viewer = this.access.viewer(user);
    await this.checkView(viewer, body);
    const { version, ...write } = body;
    if ((await this.repo.patchDraft({ id, version, write })) === null) {
      const now = await this.found(id);
      throw conflict(now.state === 'draft' ? 'stale' : 'not_draft');
    }
    return this.detail(viewer, await this.found(id));
  }

  async preview({ id, user }: One): Promise<BroadcastPreview> {
    const viewer = this.access.viewer(user);
    const campaign = await this.found(id);
    const counts = previewSchema.parse(await this.reads.preview({ viewer, id }));
    const countsOnly = counts.counts_only || !this.access.sees(user);
    const body = countsOnly ? null : await this.body(campaign, counts.sample_name);
    return {
      total: counts.total,
      left_out: counts.left_out,
      counts_only: countsOnly,
      sample_name: countsOnly ? null : counts.sample_name,
      body,
    };
  }

  private async body(campaign: BroadcastRecord, firstName: string | null): Promise<string | null> {
    const template = (await this.reads.templates()).find((t) => t.key === campaign.template_key);
    if (template === undefined) return null;
    const params = broadcastParamsSchema.catch({}).parse(campaign.params);
    return previewBody({ body: template.body_ar, params, firstName });
  }

  /** A view must be the viewer's own (contact_views are private) and usable (rule 3). */
  private async checkView(viewer: string, body: BroadcastDraftPatch): Promise<void> {
    const source = body.audience?.source;
    if (source?.kind !== 'view') return;
    const filters = await this.repo.ownView({ id: source.view_id, owner: viewer });
    if (filters === null) throw notFound('view_not_found');
    assertViewUsable(filters);
  }

  private async found(id: string): Promise<BroadcastRecord> {
    const found = await this.repo.one(id);
    if (found === null) throw notFound('broadcast_not_found');
    return found;
  }

  private async detail(viewer: string, r: BroadcastRecord): Promise<BroadcastDetail> {
    const outcomes = outcomesById(await this.reads.counts(viewer, [r.id]));
    return toBroadcastDetail(r, { outcomes: outcomes.get(r.id) ?? {}, now: new Date() });
  }
}
