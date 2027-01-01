export interface CsvButtonProps {
  label: string;
  /** Nothing to export yet, or a file already on its way. */
  disabled?: boolean;
  onClick: () => void;
}
