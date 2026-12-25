import { hrAnyPartOn, hrPartOn, type HrPart } from '@ab/settings';
import { HR_PART_OFF } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { HrSettings } from './hr.settings';

/**
 * The one place that asks whether an HR part is live (docs/81-hr.md §1): its switch, the module
 * where it governs, and the part it needs. Off: its routes answer 404 and its jobs do nothing;
 * its data stays.
 */
@Injectable()
export class HrPartGate {
  constructor(private readonly settings: HrSettings) {}

  async on(part: HrPart): Promise<boolean> {
    return hrPartOn(await this.settings.read(), part);
  }

  /**
   * Whether any part is live. While none is, an answer that every admin gets names nothing of the
   * module: an app from before it reads roles, rights and settings rows by closed lists.
   */
  async anyOn(): Promise<boolean> {
    return hrAnyPartOn(await this.settings.read());
  }

  async assertOn(part: HrPart): Promise<void> {
    if (!(await this.on(part))) throw notFound(HR_PART_OFF);
  }
}
