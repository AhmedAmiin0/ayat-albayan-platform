import { counted } from '@ab/core';
import { crmImportStatusSchema, type CrmImport } from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';

const S = t.crm.contacts.web.import;

type Line = (imp: CrmImport) => string;
const progress: Line = (imp) => counted(S.progress, imp.row_count);

/** The run's line per status; the report shows once it ended, also after a failure. */
const LINES = z
  .record(crmImportStatusSchema, z.custom<Line>())
  .readonly()
  .decode({
    uploaded: progress,
    previewed: progress,
    running: (imp) => `${progress(imp)} ${S.running}`,
    finished: () => S.finished,
    failed: () => S.failed,
  });

export const runLine = (imp: CrmImport): string => LINES[imp.status](imp);

/** A failed import continues with the rows still pending (review 2.12). */
export const resumable = (imp: CrmImport): boolean => imp.status === 'failed';

/**
 * The last start's error, shown only while the import failed: a lost answer of POST run stands
 * beside an import that runs or has finished, which the re-read shows.
 */
export const runError = (imp: CrmImport, error: string | null): string | null =>
  resumable(imp) ? error : null;

/** The report names what the rule the import ran with did to the people already there. */
export const reportExisting = (imp: CrmImport): string | undefined =>
  imp.rule === null ? undefined : S.existingDone[imp.rule];
