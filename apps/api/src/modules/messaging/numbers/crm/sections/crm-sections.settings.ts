import { CRM_SETTING_KEYS, type AcademySettings } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';
import type { CrmSettingsValues } from '@/modules/messaging/numbers/crm/gate';

/** The one writer of the crm_* switches (PATCH /settings never writes them, docs/77 §5). */
@Injectable()
export class CrmSectionsSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<CrmSettingsValues> {
    return readSlice(this.store, CRM_SETTING_KEYS);
  }

  write(values: Partial<AcademySettings>, actorId: string): Promise<void> {
    return this.store.write(values, actorId);
  }
}
