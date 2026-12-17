export interface PublishConfirmProps {
  /** Each changed price as a sentence, and whether one moved more than 30 %. */
  changes: { lines: readonly string[]; big: boolean };
  busy: boolean;
  /** A newer version was published after the draft was copied, so this one was refused. */
  stale: boolean;
  failed: boolean;
  onConfirm: () => void;
  onBack: () => void;
}
