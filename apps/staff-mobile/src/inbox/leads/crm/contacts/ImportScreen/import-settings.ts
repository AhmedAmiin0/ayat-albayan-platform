import {
  crmImportCountrySchema,
  crmImportRuleSchema,
  crmTagNameSchema,
  type CrmImport,
  type CrmImportOwner,
  type CrmImportSettings,
} from '@ab/shared';
import type { ImportChoices } from './ImportScreen.types';
import { targetKey, targetOf } from './import-targets';

export const NO_OWNER = 'none';
export const AUTO_OWNER = 'auto';

/** The server's guesses, the default rule (fill what is missing) and Saudi numbers. */
export const firstChoices = (job: CrmImport): ImportChoices => ({
  mapping: job.columns.map((_, i) => targetKey(job.guesses[i] ?? { kind: 'ignore' })),
  rule: 'fill',
  country: 'SA',
  tag: '',
  newTag: '',
  owner: NO_OWNER,
});

const ownerOf = (key: string): CrmImportOwner => {
  if (key === NO_OWNER || key === AUTO_OWNER) return { kind: key };
  return { kind: 'profile', profile_id: key };
};

/** A typed name, else the picked tag: never both (review 2.15, the run makes the tag). */
const tagOf = (c: ImportChoices): Pick<CrmImportSettings, 'tag_id' | 'tag_name'> => {
  const typed = crmTagNameSchema.safeParse(c.newTag).data ?? null;
  return { tag_id: typed === null && c.tag !== '' ? c.tag : null, tag_name: typed };
};

/** What PUT /crm/contact-imports/:id gets (the server parses it again). */
export const settingsOf = (c: ImportChoices): CrmImportSettings => ({
  mapping: c.mapping.map(targetOf),
  rule: crmImportRuleSchema.safeParse(c.rule).data ?? 'fill',
  country: crmImportCountrySchema.safeParse(c.country).data ?? 'SA',
  ...tagOf(c),
  owner: ownerOf(c.owner),
});
