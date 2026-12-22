import {
  CRM_IMPORT_COUNTRIES,
  CRM_IMPORT_RULES,
  CRM_IMPORT_TARGETS,
  crmImportTargetSchema,
  type CrmField,
  type CrmImportTarget,
} from '@ab/shared';
import { t, type FilterPill } from '@ab/mobile-kit';

const I = t.crm.contacts.phone.import;
const FIELD = 'field:';

/** One pill per target: «field» becomes one pill per live custom field. */
export const targetKey = (target: CrmImportTarget): string =>
  target.kind === 'field' ? `${FIELD}${target.field_id}` : target.kind;

export function targetOf(key: string): CrmImportTarget {
  const asField = { kind: 'field', field_id: key.slice(FIELD.length) };
  const parsed = crmImportTargetSchema.safeParse(key.startsWith(FIELD) ? asField : { kind: key });
  return parsed.success ? parsed.data : { kind: 'ignore' };
}

export const targetChoices = (fields: readonly CrmField[]) => [
  ...CRM_IMPORT_TARGETS.filter((k) => k !== 'field').map((k) => ({
    value: k,
    label: I.targets[k],
  })),
  ...fields
    .filter((f) => !f.archived)
    .map((f) => ({ value: `${FIELD}${f.id}`, label: I.fieldTarget.replace('{name}', f.name) })),
];

/** The word a column's target reads as in the mapping list. */
export const targetWord = (key: string, fields: readonly CrmField[]): string =>
  targetChoices(fields).find((c) => c.value === key)?.label ?? I.targets.ignore;

export const RULE_PILLS: FilterPill<string>[] = CRM_IMPORT_RULES.map((r) => ({
  value: r,
  label: I.rules[r],
}));

export const COUNTRY_PILLS: FilterPill<string>[] = CRM_IMPORT_COUNTRIES.map((c) => ({
  value: c,
  label: I.countries[c],
}));
