import { Injectable } from '@nestjs/common';
import { readSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

const KEYS = ['academy_timezone'] as const;

@Injectable()
export class AutomationsSettings {
  constructor(private readonly store: SettingsService) {}

  async zone(): Promise<string> {
    return (await readSlice(this.store, KEYS)).academy_timezone;
  }
}
