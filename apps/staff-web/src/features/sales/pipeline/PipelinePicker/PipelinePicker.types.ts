export interface PipelinePickerProps {
  /** Every live pipeline as a value and a label. */
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (pipeline: string) => void;
}
