import type { CrmField, CrmFieldKind } from '../../../messaging';

const BASE: CrmField = {
  id: 'f1000000-0000-4000-8000-000000000001',
  name: 'المدينة',
  kind: 'text',
  choices: [],
  archived: false,
  position: 0,
};

/** A choice field needs its choices (crmFieldCreateSchema); the other kinds have none. */
const CHOICES = ['صباحًا', 'مساءً'];

interface FieldBuilder {
  named: (name: string) => FieldBuilder;
  withChoices: (choices: string[]) => FieldBuilder;
  at: (position: number) => FieldBuilder;
  archived: () => FieldBuilder;
  build: () => CrmField;
}

function fieldBuilder(field: CrmField): FieldBuilder {
  return {
    named: (name) => fieldBuilder({ ...field, name }),
    withChoices: (choices) => fieldBuilder({ ...field, choices }),
    at: (position) => fieldBuilder({ ...field, position }),
    archived: () => fieldBuilder({ ...field, archived: true }),
    build: () => field,
  };
}

/** A custom contact field: `aField('choice').named(name).build()`. */
export function aField(kind: CrmFieldKind = 'text'): FieldBuilder {
  return fieldBuilder({ ...BASE, kind, choices: kind === 'choice' ? CHOICES : [] });
}
