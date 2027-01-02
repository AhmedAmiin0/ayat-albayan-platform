import type { UseQueryResult } from '@tanstack/react-query';

/** What a query says of its last read. */
export type ReadState = Pick<UseQueryResult, 'isError' | 'isPaused' | 'isSuccess' | 'fetchStatus'>;
