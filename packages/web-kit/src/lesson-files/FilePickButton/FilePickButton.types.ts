import type { ReactNode } from 'react';

export interface FilePickButtonProps {
  label: string;
  /** The input's accept list (MIME types). */
  accept: string;
  onFile: (file: File) => void;
  disabled?: boolean | undefined;
  /** A glyph before the label. */
  glyph?: ReactNode;
}
