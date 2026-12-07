export interface NotificationPanelProps {
  /** Close the panel (a row was opened). */
  onPick: () => void;
  /** Inside a scrolling sheet: the list flows, so the sheet body stays the only scroller. */
  bare?: boolean;
}
