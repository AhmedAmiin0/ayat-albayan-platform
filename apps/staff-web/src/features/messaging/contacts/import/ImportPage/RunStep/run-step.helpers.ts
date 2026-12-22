import type { CrmImport, CrmImportStatus } from '@ab/shared';
import { t } from '@ab/web-kit';

const S = t.crm.contacts.web.import;

/** The run's line per status; the report shows once it finished. */
const LINES: Readonly<Record<CrmImportStatus, (imp: CrmImport) => string>> = {
  uploaded: (imp) => S.progress.replace('{n}', String(imp.row_count)),
  previewed: (imp) => S.progress.replace('{n}', String(imp.row_count)),
  running: (imp) => `${S.progress.replace('{n}', String(imp.row_count))} ${S.running}`,
  finished: () => S.finished,
  failed: () => S.failed,
};

export const runLine = (imp: CrmImport): string => LINES[imp.status](imp);
