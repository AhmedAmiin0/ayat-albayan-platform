import { academyDayStart } from '@ab/time';
import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { ar } from '@/common/infra/i18n/server-text';
import { PushService } from '@/common/push/push.service';
import { BroadcastsSettings } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import {
  BroadcastRunRepo,
  CrmBroadcastReadsRepo,
} from '@/modules/messaging/messaging-jobs/broadcasts/store';
import { holdReasonOf } from './hold-rule';
import { sliceSchema, type SliceCampaign } from './slice.schemas';

/** One after another: every move takes the campaigns lock (852), so none waits on another. */
const inTurn = <T>(items: readonly T[], step: (item: T) => Promise<void>): Promise<void> =>
  items.reduce<Promise<void>>((before, item) => before.then(() => step(item)), Promise.resolve());

const changedSchema = z.object({ changed: z.literal(true) });

/** Only a hold that happened rings: another move or a failed one leaves the bell quiet. */
const movedNow = (answer: { data: unknown; error: unknown }): boolean =>
  answer.error === null && changedSchema.safeParse(answer.data).success;

interface Day {
  zone: string;
  start: Date;
}

/**
 * One pass of the campaigns job (docs/77-crm-campaigns-plan, Job and events): the switch off
 * pauses every campaign once and stops; else scheduled campaigns start, one slice queues the
 * next people, a hold fact holds its campaign with one bell, a finished one ends. The room of a
 * number is read once per academy day. Logs carry ids and counts, never a phone.
 */
@Injectable()
export class BroadcastPass {
  private readonly log = new Logger(BroadcastPass.name);
  private readonly rooms = new Map<string, number>();

  constructor(
    private readonly run: BroadcastRunRepo,
    private readonly reads: CrmBroadcastReadsRepo,
    private readonly settings: BroadcastsSettings,
    private readonly push: PushService,
  ) {}

  async once(now: Date): Promise<void> {
    if (!(await this.settings.sectionOn())) {
      const paused = await this.run.pauseAll('section_off');
      if (paused > 0) this.log.log(`campaigns paused, section off: ${paused}`);
      return;
    }
    const zone = (await this.settings.read()).academy_timezone;
    const day = { zone, start: academyDayStart(now, zone) };
    await this.startDue(now);
    const answer = sliceSchema.parse(
      await this.run.slice({ day_start: day.start.toISOString(), rooms: await this.roomsOf(day) }),
    );
    await inTurn(answer.campaigns, (c) => this.settle(c));
  }

  private async startDue(now: Date): Promise<void> {
    await inTurn(await this.run.due(now), async (due) => {
      const move = { id: due.id, actor: null, version: due.version, seen: {} };
      await this.run.move({ ...move, from: 'scheduled', to: 'running' });
    });
  }

  /** Each running sender's room, read once per number and academy day. */
  private async roomsOf(day: Day): Promise<Record<string, number>> {
    const senders = (await this.reads.running()).flatMap((r) => r.sender_key ?? []);
    const keyOf = (sender: string) => `${sender}:${day.start.toISOString()}`;
    const missing = senders.filter((s) => !this.rooms.has(keyOf(s)));
    const read = await Promise.all(missing.map((s) => this.reads.room(s, day.zone)));
    missing.forEach((s, i) => this.rooms.set(keyOf(s), read[i] ?? 0));
    return Object.fromEntries(senders.map((s) => [s, this.rooms.get(keyOf(s)) ?? 0]));
  }

  /** A hold (one bell per hold, keyed by the version it held) or the end of a finished one. */
  private async settle(c: SliceCampaign): Promise<void> {
    const held = holdReasonOf(c);
    if (held !== null) {
      const seen = { held_reason: held };
      const moved = await this.run.move({
        id: c.id,
        actor: null,
        from: 'running',
        to: 'held',
        version: c.version,
        seen,
      });
      if (!movedNow(moved)) return;
      this.log.warn(`campaign ${c.id} held: ${held}`);
      await this.push.notifyAdmins('broadcast_held', {
        subject: `broadcast:${c.id}:${c.version}`,
        vars: { name: c.name, reason: ar.crm.campaigns.holdReasons[held] },
        data: { broadcastId: c.id },
      });
      return;
    }
    if (!c.finished) return;
    await this.run.move({
      id: c.id,
      actor: null,
      from: 'running',
      to: 'done',
      version: c.version,
      seen: {},
    });
  }
}
