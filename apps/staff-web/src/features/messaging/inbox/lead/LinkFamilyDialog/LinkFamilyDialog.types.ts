export interface LinkFamilyDialogProps {
  /** The chat's lead (ThreadView.lead_id). */
  leadId: string;
  /** The chat's number, shown under the title: on a phone the dialog covers the chat. */
  phone: string;
  onClose: () => void;
  onDone: (text: string) => void;
}
