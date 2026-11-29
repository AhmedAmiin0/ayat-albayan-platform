import { useEffect } from 'react';

/** An object URL for an image receipt, revoked when the file changes or the field unmounts. */
export function useReceiptPreview(file: File | null): string | null {
  const preview = file?.type.startsWith('image/') ? URL.createObjectURL(file) : null;
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  return preview;
}
