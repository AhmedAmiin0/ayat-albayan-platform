import type { CrmImport } from '@ab/shared';
import { useState } from 'react';
import type { ImportChoices } from './ImportPage.types';

const START: ImportChoices = {
  mapping: [],
  rule: 'fill',
  country: 'SA',
  tagId: '',
  newTag: '',
  owner: 'none',
};

/** The wizard's choices; the column guesses of the uploaded file seed the mapping. */
export function useImportChoices() {
  const [choices, setChoices] = useState<ImportChoices>(START);
  return {
    choices,
    set: (patch: Partial<ImportChoices>) => setChoices({ ...choices, ...patch }),
    seed: (imp: CrmImport) => setChoices({ ...START, mapping: imp.guesses }),
  };
}
