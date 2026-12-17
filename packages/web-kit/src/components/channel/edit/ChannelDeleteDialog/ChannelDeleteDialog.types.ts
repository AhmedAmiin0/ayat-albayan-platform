export interface Props {
  /** The admin's moderation: the body says so. */
  moderator: boolean;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}
