import { applyDecorators, Controller, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CrmSection } from '@/modules/messaging/numbers/crm/gate';
import { PreviewReadOnlyGuard } from './preview-read-only.guard';

/** Every inbox controller: signed in, 404 while the inbox is off, and a preview never writes. */
export const CrmInboxController = (): ClassDecorator =>
  applyDecorators(
    ApiBearerAuth(),
    CrmSection('inbox'),
    UseGuards(PreviewReadOnlyGuard),
    Controller(),
  );
