import type { ReactNode } from 'react';

export interface LinkedBodyProps {
  text: string;
  /** How each run of text is drawn (the chat search marks its words); as written by default. */
  mark?: (text: string) => ReactNode;
}
