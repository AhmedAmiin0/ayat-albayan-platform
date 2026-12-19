import { useLayoutEffect, type RefObject } from 'react';
import { fitHeight } from './GrowingField/growing-field.helpers';

/** Refits a growing box to its text whenever the text changes, before paint (no jump). */
export function useFitHeight(box: RefObject<HTMLTextAreaElement | null>, value: unknown): void {
  useLayoutEffect(() => {
    fitHeight(box.current);
  }, [box, value]);
}
