export interface LessonActionsProps {
  onMove: () => void;
  onCancel: () => void;
  /** Why both are closed (the lesson has started on the server's clock); null: open. */
  closedReason: string | null;
}
