export interface LessonActionsProps {
  onMove: () => void;
  onCancel: () => void;
  /** Why both are closed (the lesson has started on the server's clock); null: open. */
  closedReason?: string | null | undefined;
}

export interface LessonActionsView {
  closed: boolean;
  /** The reason's id, named by both buttons while closed. */
  describedBy: string | undefined;
  reasonId: string;
}
