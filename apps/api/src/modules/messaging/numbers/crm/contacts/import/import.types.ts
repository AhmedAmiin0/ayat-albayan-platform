import type { CrmImportPlan, CrmImportSettings } from '@ab/shared';
import type { CrmImportRecord } from '@/modules/messaging/numbers/crm/contacts/store';

/** The plan the preview and the run both make from the stored rows, and who is already known. */
export interface CrmPlanned {
  record: CrmImportRecord;
  settings: CrmImportSettings;
  plan: CrmImportPlan;
  known: ReadonlySet<string>;
}
