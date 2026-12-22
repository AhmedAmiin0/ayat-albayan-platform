import type { CrmImportCountry, CrmImportRule, CrmImportTarget } from '@ab/shared';

/** What the person chose so far; nothing is written before the review step. */
export interface ImportChoices {
  mapping: CrmImportTarget[];
  rule: CrmImportRule;
  country: CrmImportCountry;
  /** '' = no tag. */
  tagId: string;
  /** A new tag typed instead of picked (tags.manage); '' = none. */
  newTag: string;
  /** 'none', 'auto' or a profile id. */
  owner: string;
}
