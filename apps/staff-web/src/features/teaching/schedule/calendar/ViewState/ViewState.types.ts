import type { FetchStatus } from '@tanstack/react-query';
import type { ReactNode } from 'react';

export interface ViewStateProps {
  query: {
    data: unknown;
    isError: boolean;
    isPlaceholderData: boolean;
    fetchStatus: FetchStatus;
  };
  /** Shown when the read failed with nothing to draw; the schedule's load error by default. */
  error?: ReactNode;
  children: ReactNode;
}

/** What stands in for the view while there is no data: the error, offline or the first load. */
export type BlankKind = 'error' | 'offline' | 'loading';
