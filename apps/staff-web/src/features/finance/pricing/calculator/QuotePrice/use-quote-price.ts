import { useId } from 'react';

export function useQuotePrice() {
  return { captionId: useId() };
}
