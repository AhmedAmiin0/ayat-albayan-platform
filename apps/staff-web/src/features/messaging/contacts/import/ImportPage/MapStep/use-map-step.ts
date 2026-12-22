import { crmImportCountrySchema, crmImportRuleSchema, manyPhoneColumns } from '@ab/shared';
import { useId } from 'react';
import { t } from '@ab/web-kit';
import {
  targetOf,
  targetValue,
} from '@/features/messaging/contacts/import/ImportPage/import-page.helpers';
import type { MapStepProps } from './MapStep.types';
import { statusOf, targetOptions } from './map-step.helpers';

const S = t.crm.contacts.web.import;

/** One row per column of the file: its sample, the target picked and what will happen to it. */
export function useMapStep({ imp, fields, choices, onChange }: MapStepProps) {
  const setTarget = (i: number, value: string) =>
    onChange({ mapping: choices.mapping.map((m, at) => (at === i ? targetOf(value) : m)) });
  return {
    headingId: useId(),
    intro: S.mapIntro.replace('{file}', imp.file_name),
    targets: targetOptions(fields),
    twoPhones: manyPhoneColumns(choices.mapping.map((m) => m.kind)),
    rows: imp.columns.map((column, i) => {
      const target = choices.mapping[i] ?? { kind: 'ignore' as const };
      const status = statusOf(target, { sample: imp.samples[i] ?? '', fields });
      return {
        key: `${i}:${column}`,
        column,
        sample: imp.samples[i] ?? '',
        value: targetValue(target),
        status,
        statusTone: status === S.status.check ? 'font-semibold text-danger' : '',
        label: S.targetOf.replace('{column}', column),
        pick: (value: string) => setTarget(i, value),
      };
    }),
    setRule: (value: string) => onChange({ rule: crmImportRuleSchema.parse(value) }),
    setCountry: (value: string) => onChange({ country: crmImportCountrySchema.parse(value) }),
  };
}
