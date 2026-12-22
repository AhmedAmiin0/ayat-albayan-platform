import { z } from 'zod';
import { crmImportRuleSchema, type CrmImportRule, type CrmImportSummary } from '../contracts';
import type { CrmImportPlan } from './import-rows.types';
import { planKeys } from './plan-keys';

/** Where a person the platform already has is counted under each duplicate rule. */
const KNOWN_AS = z
  .record(crmImportRuleSchema, z.enum(['existing', 'skipped']))
  .readonly()
  .decode({ fill: 'existing', replace: 'existing', skip: 'skipped' });

/** The wizard's step 3 summary; `existingKeys` holds the planKeys the platform already knows. */
export function summarizePlan(
  plan: CrmImportPlan,
  existingKeys: ReadonlySet<string>,
  rule: CrmImportRule,
): CrmImportSummary {
  const known = plan.drafts.filter((d) => planKeys(d).some((key) => existingKeys.has(key))).length;
  return {
    rows: plan.rows,
    created: plan.drafts.length - known,
    existing: 0,
    skipped: 0,
    [KNOWN_AS[rule]]: known,
    invalid: plan.invalid.length,
    repeated: plan.repeated.length,
  };
}
