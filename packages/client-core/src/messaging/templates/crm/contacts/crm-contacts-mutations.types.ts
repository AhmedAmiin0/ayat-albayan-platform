import type {
  CrmContactsCalls,
  CrmContactsCatalogCalls,
  CrmContactsMutation,
} from './crm-contacts-api.types';

type MutationsOf<C, K extends keyof C> = {
  [P in K]: C[P] extends (input: infer I) => Promise<infer O> ? CrmContactsMutation<I, O> : never;
};

export type CrmContactWriteKey = Exclude<
  keyof CrmContactsCalls,
  'list' | 'counts' | 'people' | 'one'
>;
export type CrmContactsMutations = MutationsOf<CrmContactsCalls, CrmContactWriteKey>;

export type CrmCatalogWriteKey = Exclude<
  keyof CrmContactsCatalogCalls,
  'tags' | 'fields' | 'views' | 'importOne'
>;
export type CrmContactsCatalogMutations = MutationsOf<CrmContactsCatalogCalls, CrmCatalogWriteKey>;
