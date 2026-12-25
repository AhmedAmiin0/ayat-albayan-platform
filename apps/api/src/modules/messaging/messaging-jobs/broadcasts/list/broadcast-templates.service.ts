import { isCodeBound, type BroadcastTemplate, type TemplateKey } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '@/common/auth/verify-token';
import { AUTOMATIC_KEYS } from '@/modules/messaging/whatsapp';
import { BroadcastAccess } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import { CrmBroadcastReadsRepo } from '@/modules/messaging/messaging-jobs/broadcasts/store';

const paramsOf = z.array(z.string()).catch([]);
const automatic: ReadonlySet<string> = new Set<TemplateKey>(AUTOMATIC_KEYS);

/**
 * Rule 1: an approved marketing template of the chat line, not a key the automatic-messages
 * switch or the follow-up check acts on, and not bound to code.
 */
@Injectable()
export class BroadcastTemplatesService {
  constructor(
    private readonly access: BroadcastAccess,
    private readonly reads: CrmBroadcastReadsRepo,
  ) {}

  async usable(user: AuthUser): Promise<{ items: BroadcastTemplate[] }> {
    this.access.viewer(user);
    const found = await this.reads.templates();
    const items = found
      .filter((t) => !automatic.has(t.key) && !isCodeBound(t.key))
      .map((t) => ({
        key: t.key,
        name: t.meta_name,
        body: t.body_ar,
        params: paramsOf.parse(t.params),
        number_ids: t.number_ids,
      }));
    return { items };
  }
}
