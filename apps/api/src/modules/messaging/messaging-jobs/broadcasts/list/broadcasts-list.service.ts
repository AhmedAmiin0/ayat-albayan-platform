import {
  broadcastAudienceSchema,
  type BroadcastCreate,
  type BroadcastList,
  type BroadcastState,
} from '@ab/shared';
import { academyDayStart } from '@ab/time';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import {
  BroadcastAccess,
  BroadcastsSettings,
  outcomesById,
  toBroadcastRow,
} from '@/modules/messaging/messaging-jobs/broadcasts/access';
import {
  CrmBroadcastReadsRepo,
  CrmBroadcastsRepo,
  type BroadcastRecord,
} from '@/modules/messaging/messaging-jobs/broadcasts/store';
import { broadcastCursorOf, parseBroadcastCursor } from './broadcast-cursor';

type Audience = BroadcastRecord['audience'];

const PAGE = 25;
const NO_TICKS = { families: false, never_wrote: false };

interface ListInput {
  state?: BroadcastState;
  cursor?: string;
}

/** The campaigns list, the today line and new drafts (docs/77-crm-campaigns-plan, Routes). */
@Injectable()
export class BroadcastsListService {
  constructor(
    private readonly access: BroadcastAccess,
    private readonly repo: CrmBroadcastsRepo,
    private readonly reads: CrmBroadcastReadsRepo,
    private readonly settings: BroadcastsSettings,
  ) {}

  async list(user: AuthUser, query: ListInput): Promise<BroadcastList> {
    const viewer = this.access.viewer(user);
    const after = query.cursor ? parseBroadcastCursor(query.cursor) : null;
    const found = await this.repo.page({ state: query.state ?? null, after, limit: PAGE });
    const page = found.slice(0, PAGE);
    const outcomes = outcomesById(
      await this.reads.counts(
        viewer,
        page.map((r) => r.id),
      ),
    );
    const last = page.at(-1);
    return {
      items: page.map((r) => toBroadcastRow(r, outcomes.get(r.id) ?? {})),
      next_cursor: found.length > PAGE && last ? broadcastCursorOf(last) : null,
      today: await this.today(),
      server_now: new Date().toISOString(),
    };
  }

  /** The number of the running campaign (else the chat line's default): rows, cap and room. */
  private async today(): Promise<BroadcastList['today']> {
    const [running] = await this.reads.running();
    const sender = running?.sender_key ?? (await this.reads.defaultSender());
    const cap = running?.day_cap ?? 250;
    if (sender === null) return { rows: 0, cap, room: 0 };
    const zone = (await this.settings.read()).academy_timezone;
    const since = academyDayStart(new Date(), zone);
    const [rows, room] = await Promise.all([
      this.reads.todayRows(sender, since),
      this.reads.room(sender, zone),
    ]);
    return { rows, cap, room };
  }

  async create(user: AuthUser, body: BroadcastCreate): Promise<{ id: string }> {
    const by = this.access.viewer(user);
    if (body.copy_of) return { id: await this.copy(by, body.copy_of) };
    const sender_key = await this.reads.defaultSender();
    const audience = body.contact_ids
      ? { source: { kind: 'people', contact_ids: body.contact_ids }, include: NO_TICKS }
      : undefined;
    const write = { ...(sender_key ? { sender_key } : {}), ...(audience ? { audience } : {}) };
    return { id: await this.repo.create({ by, write }) };
  }

  /** Copy: the same message and audience, as a new draft. */
  private async copy(by: string, id: string): Promise<string> {
    const source = await this.repo.one(id);
    if (source === null) throw notFound('broadcast_not_found');
    const { name, sender_key, template_key, params, per_minute, day_cap } = source;
    const audience = await this.audienceFor(by, source.audience);
    const write = { name, sender_key, template_key, params, audience, per_minute, day_cap };
    return this.repo.create({ by, write: { ...write, copy_of: id } });
  }

  /** A saved view is private to its owner, so another admin's copy starts with no audience. */
  private async audienceFor(by: string, audience: Audience): Promise<Audience> {
    const parsed = broadcastAudienceSchema.safeParse(audience);
    const source = parsed.data?.source;
    if (source?.kind !== 'view') return audience;
    const own = await this.repo.ownView({ id: source.view_id, owner: by });
    return own === null ? null : audience;
  }
}
