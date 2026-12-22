export interface ContactPanelProps {
  /** The chat's WhatsApp number (E.164): the contact is the one holding it. */
  thread: string;
  /** Read only while the contact sheet is open. */
  open: boolean;
}
