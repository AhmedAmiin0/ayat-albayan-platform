import { t } from '@ab/web-kit';
import type { UploadButtonProps } from './UploadButton.types';
import { useUploadButton } from './use-upload-button';

export function UploadButton({ replacing, pending, invalid, onFile }: UploadButtonProps) {
  const { id, className } = useUploadButton(pending);
  return (
    <label htmlFor={id} className={className}>
      {replacing ? t.booking.invoice.replace : t.booking.invoice.upload}
      <input
        id={id}
        type="file"
        accept="image/*,.heic,.heif,application/pdf"
        aria-invalid={invalid || undefined}
        aria-required
        disabled={pending}
        className="sr-only"
        onChange={onFile}
      />
    </label>
  );
}
