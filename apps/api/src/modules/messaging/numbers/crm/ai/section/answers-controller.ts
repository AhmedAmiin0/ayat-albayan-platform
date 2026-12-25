import { applyDecorators, Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CrmSection } from '@/modules/messaging/numbers/crm/gate';

/** Every answers controller: signed in, and 404 while the ai section is off. */
export const AnswersController = (): ClassDecorator =>
  applyDecorators(ApiBearerAuth(), CrmSection('ai'), Controller());
