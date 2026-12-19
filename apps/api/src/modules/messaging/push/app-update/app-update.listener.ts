import { anyPushKindSchema, appSideSchema } from '@ab/catalog';
import { errorMessage } from '@ab/core';
import type { EventOf } from '@ab/shared';
import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { z } from 'zod';
import { EventListeners } from '@/common/infra/domain-events';
import { PushService } from '@/common/push/push.service';
import { AppUpdateRepo } from './app-update.repo';

type Raised = EventOf<'app.min_build_raised'>['payload'];

const KIND = z.record(appSideSchema, anyPushKindSchema).readonly().decode({
  staff: 'app_update_required',
  family: 'family_app_update',
});

/**
 * app.min_build_raised (migration 20261228000710) → a push to every phone of that app, so people
 * update before they open it; the app's update cover does the rest. The bell row keyed
 * `{kind}:{side}:{min_build}:{profile}` is the dedup record: a repeated delivery pushes no one
 * twice. Never throws, so a failed read is logged and not retried.
 */
@Injectable()
export class AppUpdateListener implements OnModuleInit {
  private readonly log = new Logger(AppUpdateListener.name);

  constructor(
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(AppUpdateRepo) private readonly repo: AppUpdateRepo,
    @Inject(PushService) private readonly push: PushService,
  ) {}

  onModuleInit(): void {
    this.listeners.register({ 'app.min_build_raised': (e) => this.raised(e.payload) });
  }

  private async raised({ side, min_build }: Raised): Promise<void> {
    const event = { kind: KIND[side], subject: `${side}:${min_build}`, vars: {}, appOnly: true };
    try {
      const profileIds = await this.repo.deviceHolders(side);
      if (profileIds.length > 0) await this.push.notifyProfiles({ ...event, profileIds });
    } catch (e) {
      this.log.warn(`app.min_build_raised ${event.subject}: ${errorMessage(e)}`);
    }
  }
}
