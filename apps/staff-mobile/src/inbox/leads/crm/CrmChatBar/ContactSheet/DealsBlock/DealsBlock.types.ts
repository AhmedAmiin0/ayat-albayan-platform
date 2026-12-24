import type { DealOfChat } from '@ab/shared';

export interface DealsBlockProps {
  open: boolean;
  /** The conversation: the deals of its contact are read (SQL checks who may see them). */
  id: string;
  /** A teacher, or the admin previewing as one: never a deal. */
  teacher: boolean;
  onOpen: (deal: DealOfChat) => void;
}
