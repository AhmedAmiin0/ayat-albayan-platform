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

/** The wizard's choices; each import (a new upload, or one opened again) seeds its mapping. */
export function useImportChoices(imp: CrmImport | null) {
  const [choices, setChoices] = useState<ImportChoices>(START);
  const [seeded, setSeeded] = useState<string | null>(null);
  if (imp !== null && imp.id !== seeded) {
    setSeeded(imp.id);
    setChoices({ ...START, mapping: imp.guesses });
  }
  return {
    choices,
    set: (patch: Partial<ImportChoices>) => setChoices({ ...choices, ...patch }),
  };
}
