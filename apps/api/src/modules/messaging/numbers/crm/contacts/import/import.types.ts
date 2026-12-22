import type { CrmImportMatch, CrmImportPlan, CrmImportSettings } from '@ab/shared';
import type {
  CrmImportRecord,
  CrmImportRowRecord,
} from '@/modules/messaging/numbers/crm/contacts/store';

/**
 * The plan the preview and the run both make from the stored rows, the rows themselves, and
 * what the platform holds per key (who is known, and who the importer may not touch).
 */
export interface CrmPlanned {
  record: CrmImportRecord;
  settings: CrmImportSettings;
  plan: CrmImportPlan;
  rows: readonly CrmImportRowRecord[];
  matches: ReadonlyMap<string, CrmImportMatch>;
}
