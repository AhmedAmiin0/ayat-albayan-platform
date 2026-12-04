import { useDraftSave } from '@ab/client-core';
import { reportV2DraftSchema, v2DraftBody, type ReportView, type V2Values } from '@ab/shared';
import { useDraftPorts, useStoredDraft, viewWithDraft } from '@/teacher/report/drafts';
import { saveDraftV2 } from './api';

interface V2DraftsOptions {
  report: ReportView;
  values: V2Values;
  /** A submit is in flight: no draft save meanwhile. */
  pending: boolean;
  restore: (view: ReportView) => void;
}

/** A draft report's values: kept on the phone, restored on open, and saved to the server. */
export function useV2Drafts({ report, values, pending, restore }: V2DraftsOptions) {
  const body = v2DraftBody(values);
  useStoredDraft({
    id: report.id,
    enabled: report.status === 'draft',
    schema: reportV2DraftSchema,
    body: JSON.stringify(body),
    restore: (kept) => restore(viewWithDraft(report, kept)),
  });
  return useDraftSave({
    id: report.id,
    body,
    enabled: report.status === 'draft' && !pending,
    save: (next) => saveDraftV2(report.id, next),
    ports: useDraftPorts(),
  });
}
