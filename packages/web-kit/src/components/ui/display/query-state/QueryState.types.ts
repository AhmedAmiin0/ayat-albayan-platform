import type { ReactNode } from 'react';
import type { QueryRead as QueryStateQuery } from '@ab/client-core';

export type QueryStateKind = 'loading' | 'error' | 'empty' | 'data';

export type QueryStateLoadable = Pick<QueryStateQuery<unknown>, 'data' | 'isError'>;

export interface QueryStateProps<T> {
  query: QueryStateQuery<T>;
  children: (data: T) => ReactNode;
  /** Skeleton rows while loading. */
  rows?: number;
  /** Replaces the default skeleton, e.g. a tile's own bar. */
  loading?: ReactNode;
  /** A skeleton without role=status, for a page whose one status is its toast. */
  quiet?: boolean;
  /** Replaces the default error line, e.g. a screen with its own recovery. */
  error?: ReactNode;
  errorText?: string;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
}
