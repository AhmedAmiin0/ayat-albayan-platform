import type { Tone } from '@ab/money';
import type { ReactNode } from 'react';

export interface PillProps {
  tone: Tone;
  children: ReactNode;
  className?: string;
}
