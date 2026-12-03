import { use, useEffect } from 'react';
import { CellFrames } from './cell-frames';

/** The list's frame reporter for one cell; the frame is dropped when windowing unmounts it. */
export function useCellFrame(id: string) {
  const report = use(CellFrames);
  // Unmounted by windowing: its frame is stale once newer rows shift the content.
  useEffect(() => () => report(id, null), [report, id]);
  return report;
}
