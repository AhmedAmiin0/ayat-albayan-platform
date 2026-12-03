import type { KeyboardEvent, ReactNode } from 'react';

export interface SourceProps {
  accept: string;
  label: string;
  glyph: ReactNode;
  onFile: (file: File) => void;
  onKeyDown: (e: KeyboardEvent) => void;
}
