import type { CrmImportRule, CrmImportSummary } from '../../contracts';
import { draftFates } from './import-fate';
import type { CrmImportMatch } from '../import-rows.schemas';
import type { CrmImportPlan } from '../import-rows.types';

/**
 * The wizard's step 3 summary; `matches` holds what the platform knows per planKeys key. A
 * refused row is skipped; `no_phone` counts the rows that end with no chat, so their note and
 * owner cannot be kept (docs/77-crm-contacts-review 2.11).
 */
export function summarizePlan(
  plan: CrmImportPlan,
  matches: ReadonlyMap<string, CrmImportMatch>,
  rule: CrmImportRule,
): CrmImportSummary {
  const fates = draftFates(plan.drafts, matches, rule);
  const count = (keep: (f: (typeof fates)[number]) => boolean): number => fates.filter(keep).length;
  return {
    rows: plan.rows,
    created: count((f) => f.fate === 'created'),
    existing: count((f) => f.fate === 'existing'),
    skipped: count((f) => f.fate === 'skipped' || f.fate === 'refused'),
    invalid: plan.invalid.length,
    repeated: plan.repeated.length,
    no_phone: count((f) => (f.fate === 'created' || f.fate === 'existing') && !f.takes_owner),
  };
}
