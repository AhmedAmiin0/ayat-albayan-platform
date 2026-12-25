import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { conflict, notFound } from '@/common/http/errors';
import {
  CrmBroadcastReadsRepo,
  CrmBroadcastsRepo,
  type BroadcastRecord,
} from '@/modules/messaging/messaging-jobs/broadcasts/store';

const countsSchema = z.object({ total: z.int(), left_out: z.record(z.string(), z.int()) });

/** No template is never approved; a template without a number list is approved on its line. */
const approvedOn = (numbers: readonly string[] | undefined, sender: string | null): boolean =>
  numbers !== undefined && sender !== null && (numbers.length === 0 || numbers.includes(sender));

/** What a start checks first, and the counts it answers when they changed. */
@Injectable()
export class BroadcastReady {
  constructor(
    private readonly repo: CrmBroadcastsRepo,
    private readonly reads: CrmBroadcastReadsRepo,
  ) {}

  async found(id: string): Promise<BroadcastRecord> {
    const found = await this.repo.one(id);
    if (found === null) throw notFound('broadcast_not_found');
    return found;
  }

  /** Rule 1: approved on the sending number (no number list: approved on its line). */
  async assertTemplate(c: BroadcastRecord): Promise<void> {
    const template = (await this.reads.templates()).find((t) => t.key === c.template_key);
    if (!approvedOn(template?.number_ids, c.sender_key)) throw conflict('template_not_ready');
  }

  /** 409 estimate_changed with the counts as they are now: the person reviews again. */
  async changed(viewer: string, id: string): Promise<Error> {
    const now = countsSchema.parse(await this.reads.preview({ viewer, id }));
    return conflict('estimate_changed', now);
  }
}
