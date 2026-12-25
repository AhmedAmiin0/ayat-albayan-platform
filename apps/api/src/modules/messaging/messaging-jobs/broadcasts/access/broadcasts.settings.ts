import { crmSectionOn, type SettingKey } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice, type SettingsSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

const KEYS = ['academy_timezone'] as const satisfies readonly SettingKey[];
type BroadcastsSettingsValues = SettingsSlice<(typeof KEYS)[number]>;

/** The academy settings the campaigns read: the zone of the academy day and the switch. */
@Injectable()
export class BroadcastsSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<BroadcastsSettingsValues> {
    return readSlice(this.store, KEYS);
  }

  /**
   * crm_broadcasts_enabled (rule 16). Every settings write invalidates the cache in every API
   * copy, so a switch turned off reaches the next row and the next pass.
   */
  async sectionOn(): Promise<boolean> {
    return crmSectionOn(await this.store.all(), 'broadcasts');
  }
}
