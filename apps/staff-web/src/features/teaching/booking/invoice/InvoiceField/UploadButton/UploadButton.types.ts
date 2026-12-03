import type { ChangeEvent } from 'react';

export interface UploadButtonProps {
  /** An invoice is already chosen: the button replaces it. */
  replacing: boolean;
  pending: boolean;
  invalid: boolean;
  onFile: (e: ChangeEvent<HTMLInputElement>) => void;
}
