import type { ReactNode } from 'react';
import type { QueryRead as Read } from '@ab/client-core';

export interface LoadStateProps<T> {
  query: Read<T>;
  children: (data: T) => ReactNode;
}

export type ReadState<T> = { phase: 'data'; data: T } | { phase: 'error' } | { phase: 'loading' };
