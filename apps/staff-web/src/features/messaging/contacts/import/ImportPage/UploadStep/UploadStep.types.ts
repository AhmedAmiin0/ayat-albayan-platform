export interface UploadStepProps {
  busy: boolean;
  /** Why the file was refused, checked here first and then by the server; null when fine. */
  error: string | null;
  onFile: (file: File) => void;
}
