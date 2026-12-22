import { Module } from '@nestjs/common';
import { CrmContactsAccessModule } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmContactImportJob } from './crm-contact-import.job';
import { CrmImportFilesService } from './crm-import-files.service';
import { CrmImportPreviewService } from './crm-import-preview.service';
import { CrmImportRunService } from './crm-import-run.service';
import { CrmImportApplier } from './crm-import.applier';
import { CrmImportChoices } from './crm-import.choices';
import { CrmImportController } from './crm-import.controller';
import { CrmImportPlanner } from './crm-import.planner';

@Module({
  imports: [CrmContactsAccessModule],
  controllers: [CrmImportController],
  providers: [
    ...[CrmImportFilesService, CrmImportPreviewService, CrmImportRunService, CrmImportChoices],
    ...[CrmImportPlanner, CrmImportApplier, CrmContactImportJob],
  ],
})
export class CrmImportModule {}
