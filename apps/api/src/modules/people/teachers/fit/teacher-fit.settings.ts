import { readSettings } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { ConfigStore } from '@/common/configuration/config-store/store/config-store.service';
import { TeachersSettings } from '@/modules/people/teachers/teachers.settings';

/** Whether women teach the girls (R-OPEN). */
@Injectable()
export class TeacherFitSettings {
  constructor(
    private readonly cached: TeachersSettings,
    private readonly store: ConfigStore,
  ) {}

  /** Through the cache: the save asks again. */
  async forList(): Promise<boolean> {
    return (await this.cached.read()).gender_rule;
  }

  /** Never from the cache: an old copy could let a pair through that was just forbidden. */
  async forSave(): Promise<boolean> {
    return readSettings((await this.store.fresh()).rows).gender_rule;
  }
}
