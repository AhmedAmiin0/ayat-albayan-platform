import type { SettingKey } from '@ab/settings';
import { Inject, Injectable } from '@nestjs/common';
import { readSlice, type SettingsSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

const KEYS = ['hr_papers_backup'] as const satisfies readonly SettingKey[];

/** The academy settings a backup night reads; the switch of the backup itself is env. */
@Injectable()
export class DriveBackupSettings {
  // @Inject(Class): the class is a value here (DI), not only a type (docs/31b §3.2).
  constructor(@Inject(SettingsService) private readonly store: Pick<SettingsService, 'all'>) {}

  read(): Promise<SettingsSlice<(typeof KEYS)[number]>> {
    return readSlice(this.store, KEYS);
  }
}
