import { useId } from 'react';

export function usePaperFileField() {
  return { hintId: useId() };
}
