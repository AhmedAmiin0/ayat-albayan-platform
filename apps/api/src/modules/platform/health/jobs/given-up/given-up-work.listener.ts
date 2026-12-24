import type { EventOf } from '@ab/shared';
import { localDateIn } from '@ab/time';
import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { EventListeners } from '@/common/infra/domain-events';
import { ar } from '@/common/infra/i18n/server-text';
import { PushService } from '@/common/push/push.service';
import type { GivenUpText } from './given-up.types';

const ZONE = 'UTC';

const general = (kind: string): GivenUpText => ({
  title: ar.backgroundJobs.givenUpTitle,
  reason: ar.backgroundJobs.givenUpReason.replace('{kind}', kind),
});

/** Kinds an admin can do something about, in their words; read late, for admins may edit them. */
const OWN_WORDS: ReadonlyMap<string, () => GivenUpText> = new Map([
  [
    'report.paper',
    () => ({ title: ar.backgroundJobs.papersTitle, reason: ar.backgroundJobs.papersReason }),
  ],
]);

/**
 * work_item.failed → one admin bell a day and kind, as GivenUpAlerts does for lost events. A bell
 * that cannot be written is only logged (notifyAdmins); the report itself still shows it failed.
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

  private tell({ occurred_at: at, payload }: EventOf<'work_item.failed'>): Promise<void> {
    const { kind } = payload;
    const { title, reason } = OWN_WORDS.get(kind)?.() ?? general(kind);
    return this.push.notifyAdmins('google_sync_alert', {
      subject: `work_given_up:${localDateIn(new Date(at), ZONE)}:${kind}`,
      title,
      vars: { reason },
      bellOnly: true,
    });
  }
}
