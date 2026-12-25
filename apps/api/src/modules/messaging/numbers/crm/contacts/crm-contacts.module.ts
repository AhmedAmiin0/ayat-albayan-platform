import { Module } from '@nestjs/common';
import { CrmBulkModule } from './bulk';
import { CrmContactModule } from './contact';
import { CrmFieldsModule } from './fields';
import { CrmImportModule } from './import';
import { CrmContactsListModule } from './list';
import { MarketingRoutesModule } from './marketing';
import { CrmMergeModule } from './merge';
import { CrmTagsModule } from './tags';
import { CrmViewsModule } from './views';

/**
 * The CRM contacts (docs/77-crm-contacts-plan Task 4): every route behind @CrmSection('contacts')
 * (404 crm_section_off while crm_contacts_enabled is off) and the shared route's permission. It
 * never imports the inbox's gated routes or services, so contacts work with the inbox off.
 */
@Module({
  imports: [
    ...[CrmContactsListModule, CrmContactModule, CrmTagsModule, CrmFieldsModule],
    ...[CrmViewsModule, CrmBulkModule, CrmMergeModule, CrmImportModule, MarketingRoutesModule],
  ],
})
export class CrmContactsModule {}
