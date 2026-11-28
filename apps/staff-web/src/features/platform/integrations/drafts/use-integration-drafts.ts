import { INTEGRATION_KEYS } from '@ab/catalog';
import { createContext, useState } from 'react';
import { placeIntegrationDraft, placePlainDrafts } from './integration-drafts';
import type { HeldIntegrationDrafts, IntegrationDrafts } from './integration-drafts.types';

export function useIntegrationDrafts(): IntegrationDrafts {
  const [values, setValues] = useState<HeldIntegrationDrafts>({});
  return {
    values,
    put: (key, value) => setValues((all) => placeIntegrationDraft(all, key, value)),
    putPlain: (items, next) => setValues((all) => placePlainDrafts(all, { items, next })),
    keys: INTEGRATION_KEYS.map((d) => d.key).filter((key) => values[key] !== undefined),
  };
}

/** The panel's holder for its rows; a panel without one from above keeps its own. */
export const IntegrationDraftsContext = createContext<IntegrationDrafts>({
  values: {},
  put: () => undefined,
  putPlain: () => undefined,
  keys: [],
});
