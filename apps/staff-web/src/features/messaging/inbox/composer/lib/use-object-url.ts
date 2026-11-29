import { useEffect } from 'react';

/** An image file's object URL, revoked when it changes or on unmount; null for other files. */
export function useObjectUrl(file: File): string | null {
  const url = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return url;
}
