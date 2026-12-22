import { Module } from '@nestjs/common';
import { CrmGateModule } from '@/modules/messaging/numbers/crm/gate';
import {
  CrmContactPartsRepo,
  CrmContactsRepo,
  CrmContactWritesRepo,
  CrmFieldsRepo,
  CrmImportRowsRepo,
  CrmImportsRepo,
  CrmTagsRepo,
  CrmViewsRepo,
} from '@/modules/messaging/numbers/crm/contacts/store';
import { CrmAssignRule } from './crm-assign-rule';
import { CrmContactsAccess } from './crm-contacts-access';

const REPOS = [
  ...[CrmContactsRepo, CrmContactPartsRepo, CrmContactWritesRepo],
  ...[CrmTagsRepo, CrmFieldsRepo, CrmViewsRepo, CrmImportsRepo, CrmImportRowsRepo],
];

/** What every contacts feature module injects: the repos, the access rules and the gate. */
@Module({
  imports: [CrmGateModule],
  providers: [...REPOS, CrmContactsAccess, CrmAssignRule],
  exports: [...REPOS, CrmContactsAccess, CrmAssignRule, CrmGateModule],
})
export class CrmContactsAccessModule {}
