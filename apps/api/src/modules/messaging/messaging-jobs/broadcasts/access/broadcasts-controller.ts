import { applyDecorators, Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CrmSection } from '@/modules/messaging/numbers';

/** Every campaigns controller: signed in and 404 crm_section_off while campaigns are off. */
export const BroadcastsController = (): ClassDecorator =>
  applyDecorators(ApiBearerAuth(), CrmSection('broadcasts'), Controller());
