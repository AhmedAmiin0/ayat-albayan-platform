export interface SavedRepliesHeaderProps {
  headingId: string;
  /** saved_replies.manage: shows the add button. */
  manage: boolean;
  onAdd: () => void;
}
