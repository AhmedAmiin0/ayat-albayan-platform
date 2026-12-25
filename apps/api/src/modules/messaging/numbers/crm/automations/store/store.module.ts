import { Module } from '@nestjs/common';
import { AutomationJobRepo } from './job.repo';
import { AutomationRunsRepo } from './runs.repo';
import { AutomationsRepo } from './automations.repo';

const REPOS = [AutomationsRepo, AutomationRunsRepo, AutomationJobRepo];

@Module({ providers: REPOS, exports: REPOS })
export class AutomationsStoreModule {}
