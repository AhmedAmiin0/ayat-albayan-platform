import { CRM_SETTING_KEYS } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';
import type { CrmSettingsValues } from './crm.types';

/** The ten CRM section switches (docs/77 §5), all off by default. */
@Injectable()
export class CrmSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<CrmSettingsValues> {
    return readSlice(this.store, CRM_SETTING_KEYS);
  }
}
