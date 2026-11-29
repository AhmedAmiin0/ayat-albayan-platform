export type ForwardListState = 'loading' | 'error' | 'empty' | 'list';

export interface ForwardListRead {
  isPending: boolean;
  isError: boolean;
  count: number;
}
