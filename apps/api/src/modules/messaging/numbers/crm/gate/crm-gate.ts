import { crmSectionOn, type CrmSection } from '@ab/settings';
import { CRM_SECTION_OFF } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { CrmSettings } from './crm.settings';

/**
 * The one place a CRM phase asks whether its section is on (docs/77 §5). Off: its NEW routes
 * answer 404 crm_section_off, as if they did not exist, and its jobs skip. Today's inbox never
 * asks: no switch gates an existing route.
 */
@Injectable()
export class CrmSectionGate {
  constructor(private readonly settings: CrmSettings) {}

  async on(section: CrmSection): Promise<boolean> {
    return crmSectionOn(await this.settings.read(), section);
  }

  async assertOn(section: CrmSection): Promise<void> {
    if (!(await this.on(section))) throw notFound(CRM_SECTION_OFF);
  }
}
