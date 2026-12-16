export interface PublishConfirmProps {
  /** The number the new version will get. */
  version: number;
  busy: boolean;
  failed: boolean;
  onConfirm: () => void;
  onBack: () => void;
}
