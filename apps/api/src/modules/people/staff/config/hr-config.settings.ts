import { HR_SWITCH_KEYS, HR_VALUE_KEYS, type AcademySettings } from '@ab/settings';
import { hrSettingsView, type HrSettingsView } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { readSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

/** The one writer of the hr_* settings; PATCH /settings never writes them (docs/81-hr.md §2). */
@Injectable()
export class HrConfigSettings {
  constructor(private readonly store: SettingsService) {}

  async view(): Promise<HrSettingsView> {
    return hrSettingsView(await readSlice(this.store, [...HR_SWITCH_KEYS, ...HR_VALUE_KEYS]));
  }

  write(rows: Partial<AcademySettings>, actorId: string): Promise<void> {
    return this.store.write(rows, actorId);
  }
}
