import { addDaysIn, localDateIn, startOfDayIn } from '@ab/time';
import { Inject, Injectable } from '@nestjs/common';
import { ar } from '@/common/infra/i18n/server-text';
import { PushService } from '@/common/push/push.service';
import { GivenUpRepo } from './given-up.repo';
import type { GivenUpEvent } from './given-up.types';

const ZONE = 'UTC';

const subjectOf = (e: GivenUpEvent): string =>
  `events_given_up:${localDateIn(new Date(e.parked_at), ZONE)}:${e.kind}`;

/**
 * One admin bell per day and kind of event given up. The subject carries both because a bell once
 * written never changes: a kind given up later the same day needs a bell of its own, and a count in
 * the text would freeze. The error is left out: it may hold a person's data.
 */
@Injectable()
export class GivenUpAlerts {
  constructor(
    // @Inject(Class): the class is a value here (DI), not only a type (docs/31b §3.2).
    @Inject(GivenUpRepo) private readonly repo: GivenUpRepo,
    @Inject(PushService) private readonly push: PushService,
  ) {}

  /** From yesterday on, so an event given up just before midnight or a restart is not missed. */
  async check(now: Date): Promise<void> {
    const since = addDaysIn(startOfDayIn(now, ZONE), -1, ZONE);
    const events = await this.repo.parkedSince(since);
    const kinds = new Map(events.map((e) => [subjectOf(e), e.kind]));
    await Promise.all([...kinds].map(([subject, kind]) => this.tell(subject, kind)));
  }

  private tell(subject: string, kind: string): Promise<void> {
    return this.push.notifyAdmins('google_sync_alert', {
      subject,
      title: ar.backgroundJobs.givenUpTitle,
      vars: { reason: ar.backgroundJobs.givenUpReason.replace('{kind}', kind) },
      bellOnly: true,
    });
  }
}
