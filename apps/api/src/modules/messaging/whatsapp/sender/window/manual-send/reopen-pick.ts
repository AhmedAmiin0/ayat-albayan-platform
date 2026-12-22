import type { ReopenFields, ThreadView } from '@ab/shared';
import type { WaLine } from '@ab/catalog';
import { reopenChoiceOf, type CrmNamed } from '@ab/shared';
import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import {
  DAY_MS,
  nextReopenKey,
  reopenLive,
} from '@/modules/messaging/whatsapp/sender/window/reopen-state';
import { WindowSettings } from '@/modules/messaging/whatsapp/sender/window/window.settings';
import {
  ReopenLine,
  type MovedReopen,
} from '@/modules/messaging/whatsapp/sender/window/reopen-line';
import { ReopenPickRepo, type ReopenBubble } from './reopen-pick.repo';
import { httpError } from '@/common/http/errors';

/** A staff-picked reopen send: its dedup key in the `reopen:` family, and its 24 h life. */
export interface ReopenStamp {
  dedup: string;
  expiresAt: string;
  /** A new reopen moved to the notifications number (ReopenLine); absent: the template's line. */
  from?: MovedReopen;
}

/** The picked template's line, and when it is sent. */
interface PickAt {
  phone: string;
  line: WaLine;
  now: Date;
  /** Who sends which template: a retry of their own live reopen replays it (rule 8). */
  by: { actorId: string; key: string };
  /** The picked template and who sends it, for ReopenLine; absent (an old caller): chat. */
  template?: CrmNamed;
  teacher?: boolean;
}

/** The same staff member's live reopen of the same template: a retried POST, not a second. */
const ownRetry = (r: ReopenBubble, by: PickAt['by']): boolean =>
  r.created_by === by.actorId && r.template_key === by.key;

/**
 * A live reopen's key for the same sender's retry: the outbox meets that dedup key and answers
 * the first row (replayed), so nothing new goes. Anyone else's: 409 reopen_live.
 */
function retryKey(live: ReopenBubble, by: PickAt['by']): string {
  if (!live.dedup_key || !ownRetry(live, by)) throw httpError(409, 'reopen_live');
  return live.dedup_key;
}

const last4 = (phone: string): string => `…${phone.slice(-4)}`;
const dayBefore = (now: Date): Date => new Date(now.getTime() - DAY_MS);

/** The sent bar's fields: the newest live reopen of the last 24 h, as ReopenSent. */
const sentOf = (rows: readonly ReopenBubble[], now: Date): ReopenFields['reopen_sent'] => {
  const live = rows.find((r) => reopenLive(r, now));
  return live ? { id: live.id, template_key: live.template_key ?? '', status: live.status } : null;
};

/** The picked send takes the next reopen key, so the hold never queues a second template. */
@Injectable()
export class ReopenPick {
  private readonly log = new Logger('ReopenPick');

  constructor(
    @Inject(ReopenPickRepo) private readonly repo: ReopenPickRepo,
    @Inject(WindowSettings) private readonly settings: WindowSettings,
    @Optional() @Inject(ReopenLine) private readonly lines?: ReopenLine,
  ) {}

  /** The picked template's stamp; throws the reason it cannot reopen this chat now. */
  async stamp(at: PickAt): Promise<ReopenStamp> {
    if (at.line !== 'chat') throw httpError(400, 'reopen_not_chat_line');
    const rows = await this.repo.since(at.phone, dayBefore(at.now));
    const expiresAt = new Date(at.now.getTime() + DAY_MS).toISOString();
    const live = rows.find((r) => reopenLive(r, at.now));
    if (live) return { dedup: retryKey(live, at.by), expiresAt };
    const dedup = nextReopenKey(at.phone, rows, at.now);
    if (!dedup) throw httpError(409, 'reopen_tries_used');
    return { dedup, expiresAt, ...(await this.fromOf(at)) };
  }

  private async fromOf(at: PickAt): Promise<Pick<ReopenStamp, 'from'>> {
    const { phone, template } = at;
    const teacher = Boolean(at.teacher);
    const from = template ? await this.lines?.from({ phone, template, teacher }) : null;
    return from ? { from } : {};
  }

  /**
   * The thread page's reopen fields while its window is closed: the live reopen (the bar's
   * tick) and the academy's `chat_reopen_template` (the picker's first pick). Never throws.
   */
  async thread<T extends ThreadView>(view: T, now: Date): Promise<T> {
    if (view.session_open) return view;
    try {
      const [rows, settings] = await Promise.all([
        this.repo.since(view.phone_e164, dayBefore(now)),
        this.settings.read(),
      ]);
      const sent = sentOf(rows, now);
      return { ...view, reopen_sent: sent, ...preferred(settings.chat_reopen_template) };
    } catch (e) {
      this.log.warn(`reopen state not read for ${last4(view.phone_e164)}: ${String(e)}`);
      return view;
    }
  }
}

/** The "no template" choice names none. */
const preferred = (setting: string): Pick<ReopenFields, 'reopen_template'> => {
  const key = setting.trim();
  return key && reopenChoiceOf(key) === 'template' ? { reopen_template: key } : {};
};
