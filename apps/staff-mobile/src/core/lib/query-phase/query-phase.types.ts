export type QueryPhase = 'loading' | 'error' | 'empty' | 'ready';

export interface QueryPhaseInput {
  isError: boolean;
  hasData: boolean;
  empty: boolean;
}
