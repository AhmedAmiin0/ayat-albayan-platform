import type { ReportAttachmentView, ReportView } from '@ab/shared';
import type { Dispatch, SetStateAction } from 'react';
import { useFormCopy } from './use-form-copy';

type Files = ReportAttachmentView[];

/** A file added or removed is on the server at once: the open form and the one read before. */
export function useAttachmentList(
  report: ReportView,
  setReport: Dispatch<SetStateAction<ReportView>>,
): (next: (files: Files) => Files) => void {
  const { change } = useFormCopy(report);
  return (next) => {
    const withFiles = (r: ReportView) => ({ ...r, attachments: next(r.attachments) });
    setReport(withFiles);
    change(withFiles);
  };
}
