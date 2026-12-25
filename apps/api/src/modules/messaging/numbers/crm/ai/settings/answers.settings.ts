import { type AcademySettings, CRM_ANSWER_SETTING_KEYS } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';
import type { AnswersSettingsValues } from './settings.types';

/** The one reader and writer of the crm_answers_* values (PATCH /settings never writes them). */
@Injectable()
export class AnswersSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<AnswersSettingsValues> {
    return readSlice(this.store, CRM_ANSWER_SETTING_KEYS);
  }

  async model(): Promise<string> {
    return (await this.read()).crm_answers_model;
  }

  write(values: Partial<AcademySettings>, actorId: string): Promise<void> {
    return this.store.write(values, actorId);
  }
}
