import { applyDecorators, Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CrmSection } from '@/modules/messaging/numbers/crm/gate';

/** Every contacts controller: signed in and 404 crm_section_off while contacts are off. */
export const CrmContactsController = (): ClassDecorator =>
  applyDecorators(ApiBearerAuth(), CrmSection('contacts'), Controller());
