import { Module } from '@nestjs/common';
import { AppUpdateListener } from './app-update.listener';
import { AppUpdateRepo } from './app-update.repo';

/** The update push when an app's lowest build is raised; PushService and the events are global. */
@Module({ providers: [AppUpdateRepo, AppUpdateListener] })
export class AppUpdateModule {}
