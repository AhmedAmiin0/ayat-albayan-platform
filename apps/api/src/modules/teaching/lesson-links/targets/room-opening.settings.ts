import { joinWindowConfig, type JoinWindowConfig } from '@ab/schedule';
import type { SettingKey } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

/** The window the room's own join reads (ClassroomSettings). */
const KEYS = [
  'join_opens_before_min',
  'join_closes_after_min',
] as const satisfies readonly SettingKey[];

/** When the academy opens a lesson's room (common/settings/settings-slice.ts). */
@Injectable()
export class RoomOpeningSettings {
  constructor(private readonly store: SettingsService) {}

  async read(): Promise<JoinWindowConfig> {
    return joinWindowConfig(await readSlice(this.store, KEYS));
  }
}
