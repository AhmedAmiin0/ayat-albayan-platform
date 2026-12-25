import { useId } from 'react';

export function useReplacedPapers() {
  return { headingId: useId() };
}
