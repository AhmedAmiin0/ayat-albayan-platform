import {
  DELTA_OVERLAP_MS,
  PENDING_WINDOW_MS,
  type MessageView,
  type ThreadDelta,
} from '@ab/shared';
import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { MessageViews, type ThreadMessageRow } from '@/modules/messaging/whatsapp';
import { ReadReceipts } from '@/modules/messaging/inbox/reads/read-receipts';
import {
  visibleToSales,
  withoutLinks,
} from '@/modules/messaging/inbox/sales-threads/sales-threads';
import { assertPhone } from '@/modules/messaging/inbox/teacher-threads/teacher-scope';
import { TeacherThreadsRepo } from '@/modules/messaging/inbox/teacher-threads/teacher-threads.repo';
import { toThreadView } from '@/modules/messaging/inbox/threads/threads.mapper';
import { ThreadsRepo } from '@/modules/messaging/inbox/threads/threads.repo';
import { DeltaRepo } from './delta.repo';
import { hasGap, inboundSeen, readNow, windowOf } from './delta-window';
import type {
  Arrived,
  DeltaCaller,
  InboundSeen,
  StampInput,
  ThreadDeltaQuery,
} from './thread-delta.types';

/**
 * The open chat's periodic refresh: rows newer than `after` (and up to DELTA_OVERLAP_MS before it:
 * WhatsApp's own second can land there; clients merge by id) plus the outgoing rows still moving —
 * two reads side by side. Writes nothing unless a new inbound row arrived: then the read stamp of
 * opening the chat (admin / sales: only unread rows, Meta's receipt in the background; teacher:
 * their own teacher_thread_reads) and one thread read for the window.
 */
@Injectable()
export class ThreadDeltaService {
  /** Property-injected (the constructor is at the 3-parameter limit). */
  @Inject(ReadReceipts) private readonly receipts?: ReadReceipts;
  @Inject(TeacherThreadsRepo) private readonly teacher?: TeacherThreadsRepo;

  constructor(
    private readonly queries: ThreadsRepo,
    private readonly delta: DeltaRepo,
    private readonly views: MessageViews,
  ) {}

  async read(q: ThreadDeltaQuery, caller: DeltaCaller, now = new Date()): Promise<ThreadDelta> {
    if (caller.kind === 'teacher') assertPhone(caller.scope, q.phone);
    const from = new Date(Date.parse(q.after) - DELTA_OVERLAP_MS).toISOString();
    const since = new Date(now.getTime() - PENDING_WINDOW_MS).toISOString();
    const [rows, moving] = await Promise.all([
      this.delta.newer({ phone: q.phone, after: from, limit: q.limit }),
      this.delta.pending({ phone: q.phone, ids: q.pending, since }),
    ]);
    const fresh = rows.slice(0, q.limit).reverse();
    const shown = new Set(fresh.map((r) => r.id));
    const [messages, pending, arrived] = await Promise.all([
      this.render(fresh, caller),
      this.render(
        moving.filter((r) => !shown.has(r.id)),
        caller,
      ),
      this.arrived(fresh, { q, caller, now }),
    ]);
    const out: ThreadDelta = { messages, has_more: hasGap(rows, q), pending };
    if (!arrived) return out;
    return {
      ...out,
      thread: arrived.window,
      messages: arrived.stamped ? readNow(messages, now) : messages,
    };
  }

  private render(rows: readonly ThreadMessageRow[], caller: DeltaCaller): Promise<MessageView[]> {
    if (caller.kind !== 'sales') return Promise.all(rows.map((r) => this.views.view(r)));
    return Promise.all(
      rows.filter(visibleToSales).map(async (r) => withoutLinks(await this.views.view(r))),
    );
  }

  /** A new inbound row (created after `after`) or one still unread: the stamp and the window. */
  private async arrived(
    fresh: readonly ThreadMessageRow[],
    input: StampInput,
  ): Promise<Arrived | undefined> {
    const { q, caller, now } = input;
    const seen = inboundSeen(fresh, q.after, caller);
    if (!seen.news && !seen.unread) return undefined;
    const [row, stamped] = await Promise.all([
      this.queries.thread(q.phone),
      this.stamp(seen, input),
    ]);
    if (!row) return undefined;
    return {
      window: windowOf(toThreadView(row, now), caller.kind === 'teacher' || stamped),
      stamped,
    };
  }

  /** Teacher: their own read mark on a new row. Admin / sales: the unread rows, as on opening. */
  private async stamp(seen: InboundSeen, input: StampInput): Promise<boolean> {
    const { q, caller, now } = input;
    if (caller.kind === 'teacher') {
      if (seen.news)
        await this.need(this.teacher).stampRead({
          teacherId: caller.scope.teacherId,
          phone: q.phone,
          at: now,
        });
      return false;
    }
    if (!seen.unread) return false;
    // Only the rows this answer shows: a late row with an older created_at (catch-up) is not one.
    const upTo = seen.inbound.filter((r) => !r.read_at).map((r) => r.id);
    return (await this.need(this.receipts).open(q.phone, { now, upTo })).stamped;
  }

  private need<T>(dep: T | undefined): T {
    if (!dep) throw new ForbiddenException();
    return dep;
  }
}
