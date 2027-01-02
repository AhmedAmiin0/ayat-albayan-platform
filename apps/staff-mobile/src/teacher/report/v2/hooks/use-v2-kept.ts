import { reportV2DraftSchema, type ReportV2Draft, type ReportView } from '@ab/shared';
import { useKeptEdit, useStoredDraft } from '@/teacher/report/drafts';

interface V2Kept {
  report: ReportView;
  /** Edit is open on a sent report. */
  editing: boolean;
  body: string;
}

/**
 * The body this phone kept goes back into the form: a draft's on open, a sent report's
 * corrections when edit is opened again (kept meanwhile, as they are saved only when sent).
 */
export function useV2Kept(kept: V2Kept, restore: (draft: ReportV2Draft) => void): void {
  const { report, editing, body } = kept;
  useKeptEdit({ id: report.id, enabled: editing, body });
  useStoredDraft({
    id: report.id,
    enabled: report.status === 'draft' || editing,
    schema: reportV2DraftSchema,
    body,
    restore,
  });
}
