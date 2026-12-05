export interface AttachmentsViewerProps {
  /** The API path to GET: /payments/:id/attachments, or /sales/me/payments/:id/attachments. */
  path: string;
  /** Read after the button label so a list of them stays distinguishable. */
  name: string;
}
