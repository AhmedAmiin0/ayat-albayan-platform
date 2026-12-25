import {
  broadcastOutcomeOf,
  broadcastOutcomeSchema,
  broadcastPersonSchema,
  peopleStateSchema,
  type BroadcastOutcome,
  type BroadcastPeoplePage,
} from '@ab/shared';
import { messageStatusSchema } from '@ab/catalog';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, notFound } from '@/common/http/errors';
import { asResponse } from '@/common/http/returns';
import { BroadcastAccess } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import {
  CrmBroadcastReadsRepo,
  CrmBroadcastsRepo,
} from '@/modules/messaging/messaging-jobs/broadcasts/store';

const PAGE = 25;
const outcomeOf = broadcastOutcomeSchema.catch('stopped');
const factSchema = z.object({
  contact_id: z.uuid(),
  state: peopleStateSchema,
  message: z
    .object({ status: messageStatusSchema, error_code: z.string().nullable(), attempts: z.int() })
    .nullable(),
});

/** The cursor is the last person's id; 400 invalid_cursor for anything else. */
function afterOf(cursor: string | undefined): string | null {
  if (cursor === undefined) return null;
  const parsed = z.uuid().safeParse(cursor);
  if (!parsed.success) throw badRequest('invalid_cursor');
  return parsed.data;
}

interface One {
  id: string;
  user: AuthUser;
}

/** The people of a campaign's report and tagging them by outcome. */
@Injectable()
export class BroadcastReportService {
  constructor(
    private readonly access: BroadcastAccess,
    private readonly repo: CrmBroadcastsRepo,
    private readonly reads: CrmBroadcastReadsRepo,
  ) {}

  /** 403 needs_inbox_read: names are only for who reads every chat (SQL checks it again). */
  async people(
    { id, user }: One,
    query: { outcome?: BroadcastOutcome; cursor?: string },
  ): Promise<BroadcastPeoplePage> {
    const viewer = this.access.viewer(user);
    this.access.needs(user, 'inbox.read', 'needs_inbox_read');
    await this.assertFound(id);
    const outcome = query.outcome ?? null;
    const after = afterOf(query.cursor);
    const found = await this.reads.people({ viewer, id, outcome, after, limit: PAGE });
    const page = found.slice(0, PAGE);
    return {
      items: page.map((r) =>
        asResponse(broadcastPersonSchema, { ...r, outcome: outcomeOf.parse(r.outcome) }),
      ),
      next_cursor: found.length > PAGE ? (page.at(-1)?.id ?? null) : null,
      server_now: new Date().toISOString(),
    };
  }

  /** Tags every person of one outcome; contacts.edit (403 no_tag_right). */
  async tag({ id, user }: One, body: { tag_id: string; who: BroadcastOutcome }) {
    const by = this.access.viewer(user);
    this.access.needs(user, 'contacts.edit', 'no_tag_right');
    await this.assertFound(id);
    if (!(await this.reads.liveTag(body.tag_id))) throw notFound('tag_not_found');
    const facts = z.array(factSchema).parse(await this.reads.facts(id));
    const contacts = facts
      .filter((f) => broadcastOutcomeOf(f) === body.who)
      .map((f) => f.contact_id);
    const added =
      contacts.length === 0 ? 0 : await this.reads.tag({ contacts, tag: body.tag_id, by });
    return { added, skipped: contacts.length - added };
  }

  private async assertFound(id: string): Promise<void> {
    if ((await this.repo.one(id)) === null) throw notFound('broadcast_not_found');
  }
}
