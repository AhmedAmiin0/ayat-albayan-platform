import { Module } from '@nestjs/common';
import { CrmSectionGate } from './crm-gate';
import { CrmSectionGuard } from './crm-section.guard';
import { CrmSettings } from './crm.settings';

/** Import it in a CRM phase's module to use @CrmSection or CrmSectionGate; settings is global. */
@Module({
  providers: [CrmSettings, CrmSectionGate, CrmSectionGuard],
  exports: [CrmSettings, CrmSectionGate, CrmSectionGuard],
})
export class CrmGateModule {}
