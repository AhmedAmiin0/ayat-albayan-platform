import type { SettingKey } from '@ab/settings';
import type { AcademyClock } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { readSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

const KEYS = ['academy_timezone'] as const satisfies readonly SettingKey[];

/** The server's «now» in the academy's zone: read once a request, so every day in it agrees. */
@Injectable()
export class StaffClock {
  constructor(private readonly store: SettingsService) {}

  async read(): Promise<AcademyClock> {
    const { academy_timezone: tz } = await readSlice(this.store, KEYS);
    return { now: new Date(), tz };
  }
}
