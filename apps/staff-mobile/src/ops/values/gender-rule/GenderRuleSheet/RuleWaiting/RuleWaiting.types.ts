export interface RuleWaitingProps {
  /** The rule could not be read. */
  hasFailed: boolean;
  onRetry: () => void;
}
