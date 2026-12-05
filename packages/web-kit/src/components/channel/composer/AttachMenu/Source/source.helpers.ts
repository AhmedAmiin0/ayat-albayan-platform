import type { ChangeEvent } from 'react';

/** Clears the input so picking the same file again still fires a change. */
export const pickedFile = (onFile: (file: File) => void) => (e: ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (file) onFile(file);
};
