import { crmFieldKindSchema, type CrmField } from '@ab/shared';
import { t, type FilterPill } from '@ab/mobile-kit';
import { z } from 'zod';
import type { FieldValueInputProps } from './FieldValueInput.types';

/** How each kind is entered: a date on the native dialog, a pick, or typed text. */
const MODE = z
  .record(crmFieldKindSchema, z.enum(['text', 'number', 'date', 'pills']))
  .readonly()
  .decode({ text: 'text', number: 'number', date: 'date', boolean: 'pills', choice: 'pills' });

/** A yes/no field keeps «true» or «false»; a choice field one of its choices. */
const pillsOf = (field: CrmField): FilterPill<string>[] =>
  field.kind === 'boolean'
    ? [
        { value: 'true', label: t.common.yes },
        { value: 'false', label: t.common.no },
      ]
    : field.choices.map((c) => ({ value: c, label: c }));

/** Any day may be picked: the field holds a calendar day, not a business time. */
const ANY_DAY = { min: '1900-01-01' };

export function fieldValueInput({ field }: FieldValueInputProps) {
  const mode = MODE[field.kind];
  return {
    range: ANY_DAY,
    mode,
    pills: pillsOf(field),
    keyboard: mode === 'number' ? ('decimal-pad' as const) : ('default' as const),
  };
}
