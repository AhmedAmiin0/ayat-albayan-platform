export interface StartAnywayProps {
  clashes: readonly { key: string; text: string }[];
  reason: string;
  isReasonMissing: boolean;
  onReason: (reason: string) => void;
}
