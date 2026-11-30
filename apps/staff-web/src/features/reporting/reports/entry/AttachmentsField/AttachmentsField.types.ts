import type { ReportAttachmentView } from '@ab/shared';
import type { RefObject } from 'react';

export interface AttachmentsFieldProps {
  reportId: string;
  files: ReportAttachmentView[];
  onChange: (next: (files: ReportAttachmentView[]) => ReportAttachmentView[]) => void;
  /** canEditReport: adding and removing close with the edit window. */
  editable: boolean;
  addLabel?: string;
}

export interface AttachmentsFieldState {
  input: RefObject<HTMLInputElement | null>;
  uploading: boolean;
  removing: boolean;
  error: string | null;
  addLabel: string;
  pick: (file: File | undefined) => void;
  open: (attachmentId: string) => Promise<void>;
  remove: (attachmentId: string) => void;
}
