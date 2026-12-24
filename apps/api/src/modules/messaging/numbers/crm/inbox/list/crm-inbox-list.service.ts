import {
  inboxTabSchema,
  inboxTabsFor,
  type CrmInboxListQuery,
  type CrmInboxPage,
  type CrmInboxTeam,
  type InboxTab,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, forbidden } from '@/common/http/errors';
import { OwnNumbers } from '@/modules/messaging/numbers/own/own-numbers';
import {
  askedOwner,
  CrmInboxAccess,
  type CrmViewer,
} from '@/modules/messaging/numbers/crm/inbox/access';
import { CrmInboxRepo, type CrmPageRow } from '@/modules/messaging/numbers/crm/inbox/store';
import { cursorOf, parseCursor } from './crm-inbox-cursor';
import { toInboxRow, toTeamPerson } from './crm-inbox-list.mapper';

/** The teacher's «students» tab is not an SQL tab: it is a teacher's whole visible set. */
const SQL_TAB = z
  .record(inboxTabSchema, z.enum(['mine', 'unassigned', 'all']))
  .readonly()
  .decode({ all: 'all', unassigned: 'unassigned', mine: 'mine', students: 'all' });

/**
 * GET /crm/inbox/conversations and /crm/inbox/team (docs/77-crm-inbox-plan Task 4). A tab the
 * viewer's role and keys do not show is 403 tab_not_allowed (sales see the «all» tab only with
 * inbox.read_all). The academy's own numbers are hidden, as in today's list.
 */
@Injectable()
export class CrmInboxListService {
  constructor(
    private readonly repo: CrmInboxRepo,
    private readonly access: CrmInboxAccess,
    private readonly own: OwnNumbers,
  ) {}

  async list(q: CrmInboxListQuery, user: AuthUser): Promise<CrmInboxPage> {
    const viewer = this.access.viewer(user, q.as);
    const [hide, after] = await Promise.all([this.own.phones(), this.after(q.cursor)]);
    const found = await this.repo.page({
      viewer: viewer.id,
      tab: sqlTab(viewer, q.tab),
      status: q.status ?? null,
      assignee: askedOwner(viewer, q.assignee),
      channel: q.channel ?? null,
      asRole: viewer.preview,
      hide: [...hide],
      after,
      limit: q.limit,
    });
    const page = await this.named(found, q.limit);
    return { ...page, items: page.items.map((r) => this.access.row(viewer, r)) };
  }

  async team(now = new Date()): Promise<CrmInboxTeam> {
    const [people, queue] = await Promise.all([this.repo.team(), this.repo.queue()]);
    return {
      people: people.map((r) => toTeamPerson(r, now)),
      unassigned: queue?.unassigned ?? 0,
      oldest_unanswered_at: queue?.oldest_unanswered_at ?? null,
      server_now: now.toISOString(),
    };
  }

  /** Assignee names, and each chat's name and last message: one read each, in parallel. */
  private async named(found: CrmPageRow[], limit: number): Promise<CrmInboxPage> {
    const assignees = found.flatMap((r) => (r.assignee_id ? [r.assignee_id] : []));
    const [people, chats] = await Promise.all([
      this.repo.names(assignees),
      this.repo.chats(found.map((r) => r.phone_e164)),
    ]);
    const last = found.at(-1);
    const full = last !== undefined && found.length >= limit;
    return {
      items: found.map((r) => toInboxRow(r, { people, chats })),
      next_cursor: full ? cursorOf({ at: last.last_message_at, id: last.conversation_id }) : null,
      server_now: new Date().toISOString(),
    };
  }

  private async after(cursor: string | undefined) {
    if (cursor === undefined) return null;
    const { at, id } = parseCursor(cursor);
    const phone = await this.repo.phoneOf(id);
    if (phone === null) throw badRequest('invalid_cursor');
    return { at, phone };
  }
}

function sqlTab(viewer: CrmViewer, tab: InboxTab) {
  const { tabs } = inboxTabsFor({ role: viewer.role, keys: viewer.keys });
  if (!tabs.includes(tab)) throw forbidden('tab_not_allowed');
  return SQL_TAB[tab];
}
