import { crmFieldKindSchema, type CrmField } from '@ab/shared';
import { z } from 'zod';
import { t } from '@ab/web-kit';

interface Control {
  /** null: a select of `options`; else the input's type. */
  input: 'text' | 'number' | 'date' | null;
  options: (field: CrmField) => readonly { value: string; label: string }[];
}

const none = () => [];
const controlSchema = z.custom<Control>();

/** The control each field kind is typed in; yes/no is stored as true/false. */
export const CONTROLS = z
  .record(crmFieldKindSchema, controlSchema)
  .readonly()
  .decode({
    text: { input: 'text', options: none },
    number: { input: 'number', options: none },
    date: { input: 'date', options: none },
    boolean: {
      input: null,
      options: () => [
        { value: 'true', label: t.common.yes },
        { value: 'false', label: t.common.no },
      ],
    },
    choice: { input: null, options: (field) => field.choices.map((c) => ({ value: c, label: c })) },
  });

/** A stored value as its control names it (yes/no, not true/false); other text as it is. */
export const fieldValueLabel = (field: CrmField, value: string): string =>
  CONTROLS[field.kind].options(field).find((o) => o.value === value)?.label ?? value;
