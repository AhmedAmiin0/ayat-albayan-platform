import type { RefObject } from 'react';

export interface FilterButtonProps {
  buttonRef: RefObject<HTMLButtonElement | null>;
  count: number;
  compact: boolean;
  onOpen: () => void;
}
