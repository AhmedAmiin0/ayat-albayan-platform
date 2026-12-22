export interface SkippedSheetProps {
  open: boolean;
  /** «name: reason» per skipped person; a person with no name reads as the masked number. */
  lines: readonly string[];
  onClose: () => void;
}
