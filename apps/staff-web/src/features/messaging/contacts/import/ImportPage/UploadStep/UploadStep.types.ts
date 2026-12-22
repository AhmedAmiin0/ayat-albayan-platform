export interface UploadStepProps {
  busy: boolean;
  error: unknown;
  onFile: (file: File) => void;
}
