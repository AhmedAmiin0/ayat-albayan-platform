import { HR_SWITCH_KEYS, type HrSwitches } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

/** The six HR switches (docs/81-hr.md §1), all off by default. */
@Injectable()
export class HrSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<HrSwitches> {
    return readSlice(this.store, HR_SWITCH_KEYS);
  }
}
