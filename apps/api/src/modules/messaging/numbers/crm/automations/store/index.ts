export { AutomationJobRepo } from './job.repo';
export { AutomationRunsRepo } from './runs.repo';
export { AutomationsRepo } from './automations.repo';
export { AutomationsStoreModule } from './store.module';
export { draftOf, toAutomationDetail, toAutomationRow } from './automations.mapper';
export {
  claimedRunSchema,
  runFactsSchema,
  type ClaimedRun,
  type RunFacts,
  type TestResult,
  type WriteResult,
} from './store.schemas';
export type { RunRecord } from './store.types';
