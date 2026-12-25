import type { MouseEvent } from 'react';

/** A click on the row opens the file; the act's own click must not. */
export const ownClick = (act: () => void) => (event: MouseEvent) => {
  event.stopPropagation();
  act();
};
