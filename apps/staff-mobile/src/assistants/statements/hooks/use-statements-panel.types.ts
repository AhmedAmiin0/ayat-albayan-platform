export interface StatementsPanelInput {
  /** Set on one salesperson's own page: the list stays on them. */
  assistantId: string;
  /** The month the list opens on. */
  month: string;
  onNotice: (text: string) => void;
}
