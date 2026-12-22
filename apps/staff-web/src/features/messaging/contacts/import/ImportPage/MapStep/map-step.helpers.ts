import {
  parseFieldValue,
  CRM_IMPORT_COUNTRIES,
  CRM_IMPORT_RULES,
  CRM_IMPORT_TARGETS,
  type CrmField,
  type CrmImportTarget,
} from '@ab/shared';
import { t } from '@ab/web-kit';
import { targetValue } from '@/features/messaging/contacts/import/ImportPage/import-page.helpers';

const S = t.crm.contacts.web.import;

/** Every target a column can take: the built-in ones, then each live custom field. */
export const targetOptions = (fields: readonly CrmField[]) => [
  ...CRM_IMPORT_TARGETS.flatMap((kind) =>
    kind === 'field' ? [] : [{ value: kind, label: S.targets[kind] }],
  ),
  ...fields.map((f) => ({
    value: targetValue({ kind: 'field', field_id: f.id }),
    label: S.targets.field.replace('{name}', f.name),
  })),
];

interface Sample {
  sample: string;
  fields: readonly CrmField[];
}

/** A custom field's sample that its kind cannot store (a word in a date field…). */
function misfit(target: CrmImportTarget, { sample, fields }: Sample): boolean {
  const field = target.kind === 'field' ? fields.find((f) => f.id === target.field_id) : undefined;
  return field !== undefined && sample.trim() !== '' && !parseFieldValue(field, sample).ok;
}

/** The board's status column: not imported, check the values, the country code, or matched. */
export function statusOf(target: CrmImportTarget, sample: Sample): string {
  if (target.kind === 'ignore') return S.status.ignored;
  if (misfit(target, sample)) return S.status.check;
  return target.kind === 'phone' ? S.status.phone : S.status.matched;
}

export const RULE_OPTIONS = CRM_IMPORT_RULES.map((rule) => ({ value: rule, label: S.rules[rule] }));
export const COUNTRY_OPTIONS = CRM_IMPORT_COUNTRIES.map((c) => ({
  value: c,
  label: S.countries[c],
}));
