export interface PaperFileFieldProps {
  file: File | null;
  /** What is wrong with the file, or that there is none. */
  error: string | undefined;
  onPick: (file: File) => void;
}
