import type { SettingKey } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

const KEYS = ['sales_auto_assign'] as const satisfies readonly SettingKey[];

/** Auto-assign of new chats follows the leads' switch (sales_auto_assign). */
@Injectable()
export class InboxJobsSettings {
  constructor(private readonly store: SettingsService) {}

  async autoAssign(): Promise<boolean> {
    return (await readSlice(this.store, KEYS)).sales_auto_assign;
  }
}
