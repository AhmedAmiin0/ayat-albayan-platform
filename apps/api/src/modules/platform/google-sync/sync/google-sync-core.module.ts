import { Module } from '@nestjs/common';
import { googleEnv, loadEnv } from '@/config/env/env';
import { GoogleAlerts } from '@/modules/platform/google-sync/google-alerts';
import { GOOGLE_CLIENT_FACTORY } from '@/modules/platform/google-sync/google-client.port';
import { GoogleData } from '@/modules/platform/google-sync/google-data';
import { GoogleRuntime } from '@/modules/platform/google-sync/google-runtime';
import { GoogleSettings } from '@/modules/platform/google-sync/google-settings';
import { GoogleSettingsRepo } from '@/modules/platform/google-sync/google-settings.repo';
import { httpFactory } from '@/modules/platform/google-sync/http/google-http.client';
import { GoogleMapRepo } from '@/modules/platform/google-sync/map/google-map.repo';
import { GoogleAccountRepo } from '@/modules/platform/google-sync/oauth/google-account.repo';
import { GoogleConnection } from '@/modules/platform/google-sync/oauth/google-connection';
import { CalendarWriter } from '@/modules/platform/google-sync/writers/calendar/calendar.writer';
import { DriveFiles } from '@/modules/platform/google-sync/writers/drive/drive-files';
import { ReportPdfWriter } from '@/modules/platform/google-sync/writers/drive/report-pdf.writer';
import { SheetRowsWriter } from '@/modules/platform/google-sync/writers/sheets/sheet-rows.writer';
import { GoogleItemsRepo } from './google-items.repo';
import { GoogleSyncJob } from './google-sync.job';
import { GoogleSyncProcessor } from './google-sync.processor';
import { GoogleSyncAcademySettings } from './google-sync.settings';
import { GoogleSyncSource } from './google-sync.source.repo';
import { GoogleWriters } from './google-writers';

const clientFactory = {
  provide: GOOGLE_CLIENT_FACTORY,
  useFactory: () => httpFactory(() => googleEnv(loadEnv())),
};

/** The sync engine and its connection, shared by the oauth, admin and map routes (docs/24). */
@Module({
  providers: [
    clientFactory,
    ...[GoogleAccountRepo, GoogleItemsRepo, GoogleMapRepo, GoogleSettings],
    GoogleSettingsRepo,
    ...[GoogleSyncAcademySettings, GoogleSyncSource, GoogleData, GoogleRuntime, GoogleAlerts],
    ...[GoogleConnection, DriveFiles, CalendarWriter, ReportPdfWriter, SheetRowsWriter],
    ...[GoogleWriters, GoogleSyncProcessor, GoogleSyncJob],
  ],
  exports: [
    ...[GOOGLE_CLIENT_FACTORY, GoogleData, GoogleRuntime, GoogleMapRepo],
    ...[GoogleItemsRepo, GoogleSyncJob, GoogleConnection],
  ],
})
export class GoogleSyncCoreModule {}
