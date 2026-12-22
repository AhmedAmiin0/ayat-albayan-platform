import {
  crmImportCountrySchema,
  crmImportRuleSchema,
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
  owner: NO_OWNER,
});

const ownerOf = (key: string): CrmImportOwner => {
  if (key === NO_OWNER || key === AUTO_OWNER) return { kind: key };
  return { kind: 'profile', profile_id: key };
};

/** What PUT /crm/contact-imports/:id gets (the server parses it again). */
export const settingsOf = (c: ImportChoices): CrmImportSettings => ({
  mapping: c.mapping.map(targetOf),
  rule: crmImportRuleSchema.safeParse(c.rule).data ?? 'fill',
  country: crmImportCountrySchema.safeParse(c.country).data ?? 'SA',
  tag_id: c.tag === '' ? null : c.tag,
  tag_name: null,
  owner: ownerOf(c.owner),
});
