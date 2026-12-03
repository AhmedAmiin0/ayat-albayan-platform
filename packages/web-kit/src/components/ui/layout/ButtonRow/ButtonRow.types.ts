import type { ReactNode } from 'react';

export interface ButtonRowProps {
  /** 2–3 peer Buttons (or button-styled links), in reading order. */
  children: ReactNode;
  label?: string;
  className?: string;
}
