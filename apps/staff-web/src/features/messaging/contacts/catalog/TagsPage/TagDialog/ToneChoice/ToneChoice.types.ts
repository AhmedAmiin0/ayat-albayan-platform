import type { CSSProperties } from 'react';

export interface ToneChoiceProps {
  tones: readonly { value: string; label: string; style: CSSProperties }[];
  value: string;
  onChange: (value: string) => void;
}
