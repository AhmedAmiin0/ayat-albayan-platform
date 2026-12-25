import type { SettingKey } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice, type SettingsSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

const KEYS = ['academy_timezone'] as const satisfies readonly SettingKey[];
type BroadcastsSettingsValues = SettingsSlice<(typeof KEYS)[number]>;

/** The academy settings the campaigns read: the zone of the academy day. */
@Injectable()
export class BroadcastsSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<BroadcastsSettingsValues> {
    return readSlice(this.store, KEYS);
  }
}
