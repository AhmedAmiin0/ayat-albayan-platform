export interface MoveReasonProps {
  value: string;
  onChange: (text: string) => void;
  label?: string;
  /** Default: the teacher sees it in the student file; null = no hint. */
  hint?: string | null;
  placeholder?: string;
}
