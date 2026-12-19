import { Module } from '@nestjs/common';
import { threadRefsProviders } from '@/common/infra/crypto/thread-ref';
import { CrmGateModule } from '@/modules/messaging/numbers/crm/gate';
import {
  CrmInboxJobsRepo,
  CrmInboxMarksRepo,
  CrmInboxRepo,
  CrmInboxStateRepo,
  CrmNotesRepo,
} from '@/modules/messaging/numbers/crm/inbox/store';
import { CrmInboxAccess } from './crm-inbox-access';
import { PreviewReadOnlyGuard } from './preview-read-only.guard';

const REPOS = [CrmInboxRepo, CrmInboxStateRepo, CrmInboxMarksRepo, CrmNotesRepo, CrmInboxJobsRepo];

/** What every inbox feature module injects: the repos, the access rules and the section gate. */
@Module({
  imports: [CrmGateModule],
  providers: [...REPOS, CrmInboxAccess, PreviewReadOnlyGuard, ...threadRefsProviders],
  exports: [...REPOS, CrmInboxAccess, PreviewReadOnlyGuard, CrmGateModule],
})
export class CrmInboxAccessModule {}
