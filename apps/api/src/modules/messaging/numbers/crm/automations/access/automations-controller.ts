import { applyDecorators, Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CrmSection } from '@/modules/messaging/numbers/crm/gate';

/** Every automations controller: signed in and 404 crm_section_off while the section is off. */
export const AutomationsController = (): ClassDecorator =>
  applyDecorators(ApiBearerAuth(), CrmSection('automations'), Controller());
