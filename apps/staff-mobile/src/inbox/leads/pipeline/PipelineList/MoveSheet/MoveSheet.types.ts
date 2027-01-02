import type { ReactNode } from 'react';
import type { SheetProps } from '@ab/mobile-kit';

export interface MoveSheetProps {
  /** «Move {name}»; null = closed. */
  title: string | null;
  returnFocus: NonNullable<SheetProps['returnFocus']>;
  onClose: () => void;
  /** The stages of a lead (MoveBody) or of a deal's pipeline (DealStages). */
  children: ReactNode;
}
