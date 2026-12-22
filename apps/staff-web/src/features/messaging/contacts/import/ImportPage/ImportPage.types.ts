import type { CrmImportCountry, CrmImportRule, CrmImportTarget } from '@ab/shared';

export interface ImportPageProps {
  /** The route's ?id=: the import on screen, so leaving and coming back shows it. */
  importId: string | null;
  onImportId: (id: string | undefined) => void;
}

/** What the person chose so far; nothing is written before the review step. */
export interface ImportChoices {
  mapping: CrmImportTarget[];
  rule: CrmImportRule;
  country: CrmImportCountry;
  /** '' = no tag. */
  tagId: string;
  /** A new tag typed instead of picked; the run finds or makes it. '' = none. */
  newTag: string;
  /** 'none', 'auto' or a profile id. */
  owner: string;
}
