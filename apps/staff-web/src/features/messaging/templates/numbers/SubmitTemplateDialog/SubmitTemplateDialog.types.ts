import type { TemplateLineView, TemplateView } from '@ab/shared';

export interface SubmitTemplateDialogProps {
  template: TemplateView;
  /** The number the row goes to Meta from: its formatted phone (lines check) and server facts. */
  phone: string | undefined;
  facts: TemplateLineView | undefined;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}
