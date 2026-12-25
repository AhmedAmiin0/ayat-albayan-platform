import { academyDayStart } from '@ab/time';
import { Injectable } from '@nestjs/common';
import { AutomationsSettings } from './automations.settings';

/** The academy day (it turns at 03:00 in the academy's zone): the day of «starts today». */
@Injectable()
export class AutomationsDay {
  constructor(private readonly settings: AutomationsSettings) {}

  async start(now: Date): Promise<Date> {
    return academyDayStart(now, await this.settings.zone());
  }
}
