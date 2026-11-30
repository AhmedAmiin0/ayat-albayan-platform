import type { ReportAttachmentView } from '@ab/shared';

export interface AttachmentListProps {
  files: ReportAttachmentView[];
  editable: boolean;
  removing: boolean;
  onOpen: (attachmentId: string) => Promise<void>;
  onRemove: (attachmentId: string) => void;
}
