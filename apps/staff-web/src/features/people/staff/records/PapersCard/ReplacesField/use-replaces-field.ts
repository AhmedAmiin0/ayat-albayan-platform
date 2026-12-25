import { useId } from 'react';

export function useReplacesField() {
  return { name: useId() };
}
