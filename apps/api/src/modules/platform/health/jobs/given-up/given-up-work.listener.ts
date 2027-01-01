import type { EventOf } from '@ab/shared';
import { localDateIn } from '@ab/time';
import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { EventListeners } from '@/common/infra/domain-events';
import { ar } from '@/common/infra/i18n/server-text';
import type { WorkKind } from '@/common/jobs/work';
import { PushService } from '@/common/push/push.service';

const ZONE = 'UTC';

/** Their own module rings for each one, for it can name the thing and open it. */
const TOLD_BY_THEIR_MODULE: ReadonlySet<string> = new Set<WorkKind>(['report.paper']);

/**
 * work_item.failed → one admin bell a day and kind, as GivenUpAlerts does for lost events, unless
 * the kind's own module tells it. A bell that cannot be written is only logged (notifyAdmins).
 */
@Injectable()
export class GivenUpWorkListener implements OnModuleInit {
  constructor(
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(PushService) private readonly push: PushService,
  ) {}

  onModuleInit(): void {
    this.listeners.register({ 'work_item.failed': (e) => this.tell(e) });
  }

  private async tell({ occurred_at: at, payload }: EventOf<'work_item.failed'>): Promise<void> {
    const { kind } = payload;
    if (TOLD_BY_THEIR_MODULE.has(kind)) return;
    await this.push.notifyAdmins('google_sync_alert', {
      subject: `work_given_up:${localDateIn(new Date(at), ZONE)}:${kind}`,
      title: ar.backgroundJobs.givenUpTitle,
      vars: { reason: ar.backgroundJobs.givenUpReason.replace('{kind}', kind) },
      bellOnly: true,
    });
  }
}
